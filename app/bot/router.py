"""Decide what to do with each incoming WhatsApp message.

The WhatsApp user is the CAREGIVER. The people they look after are "patients".

Order of checks:
1. duplicates → 2. other family members (JOIN, language) → 3. new caregiver → 4. delete / language
→ 5. setup → 6. button taps → 7. text commands → 8. voice note / photo / question
   (asking "Who is this for?" first when the caregiver looks after more than one person)
"""

import logging

from app import db
from app.bot import actions, commands, family, onboarding
from app.bot.parser import IncomingMessage
from app.bot.replies import Reply
from app.bot.send import send_reply
from app.features import people
from app.features.dispatch import run_for_patient
from app.i18n import t
from app.services import ai, storage, whatsapp

log = logging.getLogger(__name__)

# Setup steps where a voice note is turned into text (the caregiver says a name)
VOICE_NAME_STEPS = {"name", "patient", "add_patient"}


def handle_message(msg: IncomingMessage) -> None:
    # WhatsApp may resend the same webhook (for example if we reply slowly). Handle each ID once.
    if not db.mark_processed(msg.id):
        log.info("Skipping duplicate message %s", msg.id)
        return

    to = msg.wa_id
    text = (msg.text or "").strip()
    command = text.upper()
    action = msg.button_id or ""

    # Other family members don't need to be users
    if command.startswith("JOIN "):
        family.handle_join(to, command.removeprefix("JOIN ").strip())
        return
    if action.startswith("famlang:"):
        family.handle_language_choice(to, action.removeprefix("famlang:"))
        return

    user, created = db.get_or_create_user(to)
    lang = user.get("language") or "en"
    if created:
        send_reply(to, onboarding.welcome_reply())
        return

    # Delete and language change work at any time
    if command in commands.DELETE_WORDS:
        send_reply(to, Reply(t(lang, "delete_confirm"), buttons=[
            ("delete:yes", t(lang, "btn_delete_yes")), ("delete:no", t(lang, "btn_cancel"))]))
        return
    if action == "delete:yes":
        storage.delete_user_recordings(user["id"])
        db.delete_user_data(to)
        whatsapp.send_text(to, t(lang, "deleted"))
        return
    if action == "delete:no":
        whatsapp.send_text(to, t(lang, "delete_cancelled"))
        return
    if command in commands.LANGUAGE_WORDS:
        db.update_user(user["id"], step="language")
        send_reply(to, onboarding.welcome_reply())
        return

    if user["step"] != "done":
        _continue_onboarding(user, msg, action or text)
        return

    if action:
        actions.handle(user, action)
        return
    if name := commands.match(text):
        commands.run(name, user)
        return

    if msg.type not in ("audio", "image") and not (msg.type == "text" and text):
        whatsapp.send_text(to, t(lang, "unsupported"))
        return
    # Voice note, prescription photo or question: for which person?
    if patient := people.choose_patient(user, msg):
        run_for_patient(user, patient, msg)


def _continue_onboarding(user: dict, msg: IncomingMessage, answer: str) -> None:
    to = user["wa_id"]
    if msg.type == "audio" and user["step"] in VOICE_NAME_STEPS:
        audio, mime = whatsapp.download_media(msg.media_id)
        answer = onboarding.clean_spoken_name(ai.transcribe(audio, msg.mime_type or mime))
    elif msg.type != "text":
        whatsapp.send_text(to, t(user.get("language"), "finish_setup"))
        return
    patient_count = len(db.list_patients(user["id"])) if user["step"] in ("patient", "add_patient") else 0
    result = onboarding.handle(user, answer, patient_count)
    if result.new_patient:
        db.add_patient(user["id"], result.new_patient)
    if result.updates:
        db.update_user(user["id"], **result.updates)
    for reply in result.replies:
        send_reply(to, reply)
