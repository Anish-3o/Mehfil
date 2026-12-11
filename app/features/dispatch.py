"""Run an AI-powered task (voice note, prescription photo or question) for one patient.

Used by the router (when the patient is known straight away) and by the
"for:<patient_id>" button (after the caregiver chose who it is for).
"""

from app import db
from app.bot.parser import IncomingMessage
from app.core.clock import today_ist
from app.core.config import get_settings
from app.features.prescriptions import process_prescription
from app.features.questions import answer_question
from app.features.visits import process_audio
from app.i18n import t
from app.services import whatsapp


def run_for_patient(user: dict, patient: dict, msg: IncomingMessage) -> None:
    # These call the AI, so they count towards the daily limit
    if db.bump_usage(user["id"], today_ist()) > get_settings().daily_ai_limit:
        whatsapp.send_text(user["wa_id"], t(user.get("language"), "daily_limit"))
        return
    if msg.type == "audio":
        process_audio(user, patient, msg)
    elif msg.type == "image":
        process_prescription(user, patient, msg)
    else:
        answer_question(user, patient, msg.text or "")
