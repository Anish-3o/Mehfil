"""Doctor visits: voice note → summary + saved recording; listen again; past visits."""

import logging

from app import db
from app.bot.parser import IncomingMessage
from app.bot.replies import Reply
from app.bot.send import send_reply, send_voice
from app.domain.chunking import chunk_text
from app.domain.formatting import render_visit_card
from app.domain.medicines import normalize_medicines, remindable
from app.features.questions import answer_question
from app.features.reminder_times import user_times
from app.i18n import language_name, t
from app.prompts import SUMMARY_SYSTEM, SUMMARY_USER, fill
from app.services import ai, storage, whatsapp

log = logging.getLogger(__name__)

MIN_TRANSCRIPT_CHARS = 20


def process_audio(user: dict, patient: dict, msg: IncomingMessage) -> None:
    to = user["wa_id"]
    lang = user.get("language") or "en"
    whatsapp.send_text(to, t(lang, "listening"))

    audio, downloaded_mime = whatsapp.download_media(msg.media_id)
    mime_type = msg.mime_type or downloaded_mime
    transcript = ai.transcribe(audio, mime_type).strip()
    if len(transcript) < MIN_TRANSCRIPT_CHARS:
        whatsapp.send_text(to, t(lang, "too_short"))
        return

    # Caregivers often SPEAK their questions. Don't turn those into "doctor visits".
    if ai.classify_voice_note(transcript) == "question":
        answer_question(user, patient, transcript, voice=True)
        return

    process_visit(user, patient, transcript, audio, mime_type)


def process_visit(user: dict, patient: dict, transcript: str, audio: bytes, mime_type: str) -> None:
    to = user["wa_id"]
    lang = user.get("language") or "en"
    name = patient["name"]
    family = user.get("family_wa_id")
    family_lang = (user.get("family_language") or "en") if family else "en"

    # 1. Structured summary about the patient, in the caregiver's (and family member's) language
    summary = ai.chat_json(
        fill(SUMMARY_SYSTEM, patient=name, language=language_name(lang),
             family_language=language_name(family_lang)),
        fill(SUMMARY_USER, patient=name, language=language_name(lang), transcript=transcript),
    )
    summary_text = str(summary.get("summary_text") or "").strip()
    summary_en = str(summary.get("summary_text_en") or summary_text).strip()
    if not summary_text:
        raise ValueError("AI returned an empty summary")
    medicines = normalize_medicines(summary.get("medicines"))

    # 2. Save the visit, the original recording, searchable pieces and medicines
    visit_id = db.save_visit(user["id"], patient["id"], transcript, summary, summary_text)
    storage.save_recording(user["id"], visit_id, audio, mime_type)
    chunks = chunk_text(transcript) + [summary_text]
    if summary_en != summary_text:
        chunks.append(summary_en)
    db.save_chunks(visit_id, user["id"], patient["id"], chunks, ai.embed(chunks))
    if medicines:
        db.save_medicines(user["id"], patient["id"], "visit", visit_id, medicines)

    # 3. Reply: easy-to-scan card, the same summary as a voice note, then next steps
    whatsapp.send_text(to, render_visit_card(summary, medicines, lang, user_times(user), name))
    send_voice(to, summary_text)
    buttons = [(f"replay:{visit_id}", t(lang, "btn_listen"))]
    if remindable(medicines):
        buttons.append((f"remind_on:visit:{visit_id}", t(lang, "btn_set_reminders")))
    send_reply(to, Reply(t(lang, "what_next"), buttons=buttons))

    # 4. Copy to the other family member, in their language
    if family:
        family_text = str(summary.get("summary_text_family") or summary_en).strip()
        header = t(family_lang, "family_header", name=name)
        try:
            whatsapp.send_text(family, f"{header}\n\n{family_text}{t(family_lang, 'footer')}")
        except Exception:
            # Outside WhatsApp's 24-hour window this needs an approved template (see README).
            log.exception("Could not send the family copy")


def send_recording(user: dict, visit_id: int | None) -> None:
    lang = user.get("language") or "en"
    recording = storage.load_recording(user["id"], visit_id)
    if not recording:
        whatsapp.send_text(user["wa_id"], t(lang, "no_recordings"))
        return
    whatsapp.send_text(user["wa_id"], t(lang, "recording_from", name=recording.get("patient_name") or "",
                                        date=f"{recording['created_at']:%d %b %Y}"))
    whatsapp.send_audio(user["wa_id"], recording["audio"], recording["mime_type"])


def send_visit_list(user: dict) -> None:
    lang = user.get("language") or "en"
    visits = db.list_visits(user["id"])
    if not visits:
        whatsapp.send_text(user["wa_id"], t(lang, "no_recordings"))
        return
    rows = [
        (f"visit:{v['id']}", f"{(v.get('patient_name') or '')[:12]} · {v['created_at']:%d %b}",
         v["summary_text"][:72])
        for v in visits
    ]
    send_reply(user["wa_id"], Reply(t(lang, "visits_title"), list_rows=rows, list_button=t(lang, "visits_button")))


def send_visit(user: dict, visit_id: int) -> None:
    lang = user.get("language") or "en"
    visit = db.get_visit(user["id"], visit_id)
    if not visit:
        whatsapp.send_text(user["wa_id"], t(lang, "no_recordings"))
        return
    summary = visit["summary"] or {}
    card = render_visit_card(summary, normalize_medicines(summary.get("medicines")), lang, user_times(user),
                             visit.get("patient_name") or "")
    whatsapp.send_text(user["wa_id"], f"📅 {visit['created_at']:%d %b %Y}\n\n{card}")
    send_reply(user["wa_id"], Reply(t(lang, "what_next"), buttons=[(f"replay:{visit_id}", t(lang, "btn_listen"))]))
