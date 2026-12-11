"""Medicine reminders for the caregiver: turning them on/off, "Given", and the scheduled job.

The scheduled job (GET /cron/reminders, every ~15 minutes):
1. For each patient, if one of their caregiver's slot times just started, send the
   caregiver one reminder listing that patient's medicines for the slot, with a
   "✅ Given" button.
2. If a reminder wasn't marked given after MISSED_DOSE_MINUTES, alert the other family member.
3. Clean up old duplicate-check rows.

Reminders and alerts are started by us, so WhatsApp requires approved
message templates for them (see README).
"""

import logging
from datetime import datetime
from itertools import groupby

from app import db
from app.core.clock import now_ist, today_ist
from app.core.config import get_settings
from app.domain.formatting import format_schedule, medicines_short_text, reminder_times_text
from app.domain.medicines import due_slot, merge_times
from app.features.reminder_times import user_times
from app.i18n import t
from app.services import whatsapp

log = logging.getLogger(__name__)


# ---------- caregiver actions ----------

def activate(user: dict, source: str, source_id: int) -> None:
    lang = user.get("language") or "en"
    today = today_ist()
    patient_ids = db.activate_medicines(user["id"], source, source_id, today)
    if not patient_ids:
        whatsapp.send_text(user["wa_id"], t(lang, "reminders_already"))
        return
    for patient_id in patient_ids:
        meds = db.active_medicines(user["id"], today, patient_id)
        if not meds:
            continue
        slots = {slot for med in meds for slot in med["slots"]}
        message = t(lang, "reminders_set", name=meds[0]["patient_name"],
                    times=reminder_times_text(slots, lang, user_times(user)))
        if user.get("family_wa_id"):
            message += "\n\n" + t(lang, "reminders_family_note")
        message += "\n\n" + t(lang, "times_hint")
        whatsapp.send_text(user["wa_id"], message)


def discard(user: dict, source: str, source_id: int) -> None:
    db.discard_medicines(user["id"], source, source_id)
    whatsapp.send_text(user["wa_id"], t(user.get("language"), "rx_rejected"))


def mark_taken(user: dict, log_id: int | None) -> None:
    lang = user.get("language")
    name = db.mark_taken(user["id"], log_id)
    whatsapp.send_text(user["wa_id"], t(lang, "taken_ack", name=name) if name else t(lang, "nothing_to_mark"))


def send_medicines(user: dict) -> None:
    lang = user.get("language") or "en"
    medicines = db.active_medicines(user["id"], today_ist())
    if not medicines:
        whatsapp.send_text(user["wa_id"], t(lang, "no_medicines"))
        return
    times = user_times(user)
    sections = [
        f"👤 {meds[0]['patient_name']}\n\n" + format_schedule(meds, lang, times)
        for meds in (list(group) for _, group in groupby(medicines, key=lambda m: m["patient_id"]))
    ]
    whatsapp.send_text(
        user["wa_id"],
        f"{t(lang, 'my_medicines_header')}\n\n" + "\n\n".join(sections)
        + f"\n\n{t(lang, 'times_hint')}\n{t(lang, 'stop_hint')}",
    )


def stop(user: dict) -> None:
    db.stop_reminders(user["id"])
    whatsapp.send_text(user["wa_id"], t(user.get("language"), "reminders_stopped"))


# ---------- scheduled job ----------

def template_language(lang: str | None) -> str:
    """Use this language if we have an approved template in it, else English."""
    allowed = get_settings().template_languages
    return lang if lang in allowed else ("en" if "en" in allowed else allowed[0])


def run_reminders(now: datetime | None = None) -> dict:
    settings = get_settings()
    now = now or now_ist()
    today = now.date()
    result = {"sent": 0, "failed": 0, "family_alerts": 0}

    rows = db.active_reminder_rows(today)
    for patient_id, patient_rows in groupby(rows, key=lambda r: r["patient_id"]):
        patient_rows = list(patient_rows)
        first = patient_rows[0]
        times = merge_times(settings.reminder_times, first.get("reminder_times"))
        slot = due_slot(now, times, settings.reminder_window_minutes)
        slot_rows = [r for r in patient_rows if slot and slot in r["slots"]]
        if not slot_rows:
            continue

        lang = template_language(first["language"])
        meds_text = medicines_short_text(slot_rows, lang)
        log_id = db.claim_reminder(first["user_id"], patient_id, today, slot, meds_text)
        if log_id is None:
            continue  # already sent for this patient and slot today
        try:
            whatsapp.send_template(
                first["wa_id"],
                settings.reminder_template,
                lang,
                [first["user_name"] or "-", first["patient_name"], t(lang, f"slot_{slot}"), meds_text],
                quick_reply_payloads=[f"taken:{log_id}"],
            )
            db.mark_reminder_sent(log_id)
            result["sent"] += 1
        except Exception:
            log.exception("Reminder failed for patient %s", patient_id)
            db.release_reminder(log_id)  # the next run will try again
            result["failed"] += 1

    for row in db.missed_doses(settings.missed_dose_minutes):
        lang = template_language(row.get("family_language"))
        try:
            whatsapp.send_template(
                row["family_wa_id"],
                settings.missed_dose_template,
                lang,
                [row["patient_name"] or "-", t(lang, f"slot_{row['slot']}"), row["medicines_text"]],
            )
            db.mark_family_notified(row["id"])
            result["family_alerts"] += 1
        except Exception:
            log.exception("Missed-dose alert failed for reminder %s", row["id"])

    try:
        db.cleanup_processed()
    except Exception:
        log.exception("Cleanup of processed messages failed")
    return result
