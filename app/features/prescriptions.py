"""Prescription photo → medicine schedule → caregiver confirms → reminders."""

from app import db
from app.bot.parser import IncomingMessage
from app.bot.replies import Reply
from app.bot.send import send_reply, send_voice
from app.domain.formatting import format_schedule
from app.domain.medicines import normalize_medicines, remindable
from app.features.reminder_times import user_times
from app.i18n import language_name, t
from app.services import ai, whatsapp


def _lines(data: dict, key: str) -> list[str]:
    return [str(x).strip() for x in data.get(key) or [] if str(x).strip()]


def process_prescription(user: dict, patient: dict, msg: IncomingMessage) -> None:
    to = user["wa_id"]
    lang = user.get("language") or "en"
    name = patient["name"]

    whatsapp.send_text(to, t(lang, "reading_prescription"))
    image, downloaded_mime = whatsapp.download_media(msg.media_id)
    data = ai.read_prescription(image, msg.mime_type or downloaded_mime, language_name(lang), name)

    if not data.get("is_prescription", True):
        whatsapp.send_text(to, t(lang, "not_prescription"))
        return
    medicines = normalize_medicines(data.get("medicines"))
    if not medicines:
        whatsapp.send_text(to, t(lang, "rx_unreadable"))
        return

    rx_id = db.save_prescription(user["id"], patient["id"], data)
    db.save_medicines(user["id"], patient["id"], "prescription", rx_id, medicines)

    # Show the schedule, clearly marked "please double-check"
    parts = [t(lang, "rx_header", name=name), format_schedule(medicines, lang, user_times(user))]
    if other := _lines(data, "other_instructions"):
        parts.append(f"📌 {t(lang, 'sec_other')}\n" + "\n".join(f"• {o}" for o in other))
    if unclear := _lines(data, "unclear"):
        parts.append(f"❓ {t(lang, 'sec_unclear')}\n" + "\n".join(f"• {u}" for u in unclear))
    parts.append(t(lang, "rx_warning"))
    whatsapp.send_text(to, "\n\n".join(parts))

    if spoken := str(data.get("spoken_summary") or "").strip():
        send_voice(to, spoken)

    if remindable(medicines):
        send_reply(to, Reply(t(lang, "confirm_reminders_q", name=name), buttons=[
            (f"remind_on:prescription:{rx_id}", t(lang, "btn_correct")),
            (f"remind_off:prescription:{rx_id}", t(lang, "btn_wrong")),
        ]))
