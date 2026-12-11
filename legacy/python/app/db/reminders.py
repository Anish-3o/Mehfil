"""Reminder log: which reminders went out, which were given, which were missed."""

from datetime import date

from app.db.connection import connect


def active_reminder_rows(today: date) -> list[dict]:
    """Every active medicine today with its patient and caregiver, ordered by patient.
    The reminders feature works out each caregiver's due slot from their own times."""
    with connect() as conn:
        return conn.execute(
            "select u.id as user_id, u.wa_id, u.name as user_name, u.language, u.reminder_times, "
            "p.id as patient_id, p.name as patient_name, m.name, m.dose, m.food, m.slots "
            "from medicines m join patients p on p.id = m.patient_id join users u on u.id = m.user_id "
            "where m.active and m.start_date <= %s and (m.end_date is null or m.end_date >= %s) "
            "order by p.id, m.id",
            (today, today),
        ).fetchall()


def claim_reminder(user_id: int, patient_id: int, day: date, slot: str, medicines_text: str) -> int | None:
    """Reserve today's reminder for this patient and slot. None if already sent (or being sent)."""
    with connect() as conn:
        row = conn.execute(
            "insert into reminder_log (user_id, patient_id, log_date, slot, medicines_text) "
            "values (%s, %s, %s, %s, %s) on conflict (patient_id, log_date, slot) do nothing returning id",
            (user_id, patient_id, day, slot, medicines_text),
        ).fetchone()
    return row["id"] if row else None


def mark_reminder_sent(log_id: int) -> None:
    with connect() as conn:
        conn.execute("update reminder_log set sent_at = now() where id = %s", (log_id,))


def release_reminder(log_id: int) -> None:
    """Sending failed: remove the reservation so the next scheduler run can retry."""
    with connect() as conn:
        conn.execute("delete from reminder_log where id = %s and sent_at is null", (log_id,))


def mark_taken(user_id: int, log_id: int | None = None) -> str | None:
    """Mark a reminder as given: a specific one, or the latest one from the last 12 hours.
    Returns the patient's name, or None if there was nothing to mark."""
    with connect() as conn:
        if log_id is not None:
            row = conn.execute(
                "update reminder_log r set taken_at = coalesce(r.taken_at, now()) from patients p "
                "where r.id = %s and r.user_id = %s and p.id = r.patient_id returning p.name",
                (log_id, user_id),
            ).fetchone()
        else:
            row = conn.execute(
                "update reminder_log r set taken_at = now() from patients p where r.id = ("
                "  select id from reminder_log where user_id = %s and taken_at is null "
                "  and sent_at > now() - interval '12 hours' order by sent_at desc limit 1"
                ") and p.id = r.patient_id returning p.name",
                (user_id,),
            ).fetchone()
    return row["name"] if row else None


def missed_doses(after_minutes: int) -> list[dict]:
    """Reminders not marked given after `after_minutes`, for caregivers with another family member."""
    with connect() as conn:
        return conn.execute(
            "select r.id, r.slot, r.medicines_text, p.name as patient_name, "
            "u.family_wa_id, u.family_language "
            "from reminder_log r join users u on u.id = r.user_id join patients p on p.id = r.patient_id "
            "where r.taken_at is null and r.family_notified_at is null and u.family_wa_id is not null "
            "and r.sent_at < now() - make_interval(mins => %s) "
            "and r.sent_at > now() - interval '12 hours'",
            (after_minutes,),
        ).fetchall()


def mark_family_notified(log_id: int) -> None:
    with connect() as conn:
        conn.execute("update reminder_log set family_notified_at = now() where id = %s", (log_id,))
