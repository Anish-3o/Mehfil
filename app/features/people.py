"""The people a caregiver looks after, and "Who is this for?".

When a caregiver sends a voice note, photo or question:
- one person added  -> it's for them, no question asked
- a question that names one person ("Can Papa eat bananas?") -> it's for them
- otherwise -> save the message as "pending", ask "Who is this for?" with buttons,
  and continue when they tap a name (button id "for:<patient_id>")
"""

import re

from app import db
from app.bot.parser import IncomingMessage
from app.bot.replies import Reply
from app.bot.send import send_reply
from app.i18n import t
from app.services import whatsapp


def find_named_patient(patients: list[dict], text: str) -> dict | None:
    """The one person whose name appears in the text as a whole word, if exactly one does."""
    lowered = text.lower()
    found = [p for p in patients
             if re.search(rf"(?<!\w){re.escape(p['name'].lower())}(?!\w)", lowered)]
    return found[0] if len(found) == 1 else None


def chooser(lang: str, patients: list[dict]) -> Reply:
    if len(patients) <= 3:
        return Reply(t(lang, "whose_q"), buttons=[(f"for:{p['id']}", p["name"]) for p in patients])
    return Reply(t(lang, "whose_q"), list_rows=[(f"for:{p['id']}", p["name"], "") for p in patients],
                 list_button=t(lang, "whose_button"))


def choose_patient(user: dict, msg: IncomingMessage) -> dict | None:
    """Returns the patient this message is for, or None after asking the caregiver."""
    lang = user.get("language") or "en"
    patients = db.list_patients(user["id"])
    if not patients:
        whatsapp.send_text(user["wa_id"], t(lang, "no_patients"))
        return None
    if len(patients) == 1:
        return patients[0]
    if msg.type == "text" and (named := find_named_patient(patients, msg.text or "")):
        return named
    db.update_user(user["id"], pending={
        "type": msg.type, "text": msg.text, "media_id": msg.media_id, "mime_type": msg.mime_type,
    })
    send_reply(user["wa_id"], chooser(lang, patients))
    return None


def take_pending(user: dict, patient_id: int) -> tuple[dict, IncomingMessage] | None:
    """After a "for:<id>" tap: the chosen patient and the message that was waiting."""
    patient = db.get_patient(user["id"], patient_id)
    pending = user.get("pending")
    if not patient or not pending:
        whatsapp.send_text(user["wa_id"], t(user.get("language"), "pending_expired"))
        return None
    db.update_user(user["id"], pending=None)
    msg = IncomingMessage(
        id="pending", wa_id=user["wa_id"], type=pending.get("type", "text"), text=pending.get("text"),
        media_id=pending.get("media_id"), mime_type=pending.get("mime_type"),
    )
    return patient, msg


def start_adding(user: dict) -> None:
    """ADD PERSON: the next message is the new person's name."""
    db.update_user(user["id"], step="add_patient")
    whatsapp.send_text(user["wa_id"], t(user.get("language"), "add_patient_ask"))
