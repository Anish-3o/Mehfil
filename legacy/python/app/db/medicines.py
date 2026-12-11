"""Prescriptions and medicines (from visit recordings or prescription photos), per patient."""

from datetime import date

from app.db.connection import connect, jsonb


def save_prescription(user_id: int, patient_id: int, data: dict) -> int:
    with connect() as conn:
        row = conn.execute(
            "insert into prescriptions (user_id, patient_id, data) values (%s, %s, %s) returning id",
            (user_id, patient_id, jsonb(data)),
        ).fetchone()
    return row["id"]


def save_medicines(user_id: int, patient_id: int, source: str, source_id: int, medicines: list[dict]) -> None:
    with connect() as conn:
        with conn.cursor() as cur:
            cur.executemany(
                "insert into medicines (user_id, patient_id, source, source_id, name, dose, slots, food, "
                "duration_days, notes) values (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                [
                    (user_id, patient_id, source, source_id, m["name"], m["dose"], m["slots"], m["food"],
                     m["duration_days"], m["notes"])
                    for m in medicines
                ],
            )


def activate_medicines(user_id: int, source: str, source_id: int, start: date) -> list[int]:
    """Turn on reminders for one visit/prescription. Returns the patient ids affected
    (empty if nothing changed)."""
    with connect() as conn:
        rows = conn.execute(
            "update medicines set active = true, start_date = %s, "
            "end_date = case when duration_days is null then null "
            "               else %s::date + (duration_days - 1) end "
            "where user_id = %s and source = %s and source_id = %s and not active "
            "and cardinality(slots) > 0 returning patient_id",
            (start, start, user_id, source, source_id),
        ).fetchall()
    return sorted({r["patient_id"] for r in rows})


def discard_medicines(user_id: int, source: str, source_id: int) -> None:
    with connect() as conn:
        conn.execute(
            "delete from medicines where user_id = %s and source = %s and source_id = %s and not active",
            (user_id, source, source_id),
        )


def active_medicines(user_id: int, today: date, patient_id: int | None = None) -> list[dict]:
    """Active medicines for all of a caregiver's patients (or just one), ordered by patient."""
    query = (
        "select m.patient_id, p.name as patient_name, m.name, m.dose, m.slots, m.food, "
        "m.duration_days, m.notes from medicines m join patients p on p.id = m.patient_id "
        "where m.user_id = %s and m.active and m.start_date <= %s "
        "and (m.end_date is null or m.end_date >= %s) "
    )
    params: tuple = (user_id, today, today)
    if patient_id is not None:
        query += "and m.patient_id = %s "
        params += (patient_id,)
    with connect() as conn:
        return conn.execute(query + "order by m.patient_id, m.id", params).fetchall()


def stop_reminders(user_id: int) -> None:
    with connect() as conn:
        conn.execute("update medicines set active = false where user_id = %s and active", (user_id,))
