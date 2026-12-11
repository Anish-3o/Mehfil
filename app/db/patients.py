"""The elderly family members a caregiver looks after."""

from app.db.connection import connect


def add_patient(user_id: int, name: str) -> int:
    with connect() as conn:
        row = conn.execute(
            "insert into patients (user_id, name) values (%s, %s) returning id", (user_id, name)
        ).fetchone()
    return row["id"]


def list_patients(user_id: int) -> list[dict]:
    with connect() as conn:
        return conn.execute(
            "select id, name from patients where user_id = %s order by id", (user_id,)
        ).fetchall()


def get_patient(user_id: int, patient_id: int) -> dict | None:
    """Only returns the patient if they belong to this caregiver."""
    with connect() as conn:
        return conn.execute(
            "select id, name from patients where user_id = %s and id = %s", (user_id, patient_id)
        ).fetchone()
