"""Doctor visits, their recordings and the searchable pieces used for "ask later"."""

from app.db.connection import connect, jsonb, vector


def save_visit(user_id: int, patient_id: int, transcript: str, summary: dict, summary_text: str) -> int:
    with connect() as conn:
        row = conn.execute(
            "insert into visits (user_id, patient_id, transcript, summary, summary_text) "
            "values (%s, %s, %s, %s, %s) returning id",
            (user_id, patient_id, transcript, jsonb(summary), summary_text),
        ).fetchone()
    return row["id"]


def save_recording(visit_id: int, audio: bytes | None, mime_type: str, storage_key: str | None) -> None:
    """Either the audio itself (Postgres storage) or a key pointing to file storage."""
    with connect() as conn:
        conn.execute(
            "insert into recordings (visit_id, audio, mime_type, storage_key) values (%s, %s, %s, %s) "
            "on conflict (visit_id) do nothing",
            (visit_id, audio, mime_type, storage_key),
        )


def get_recording(user_id: int, visit_id: int | None = None) -> dict | None:
    """A specific visit's recording, or the caregiver's latest one if visit_id is None."""
    query = (
        "select r.audio, r.mime_type, r.storage_key, v.id as visit_id, v.created_at, "
        "p.name as patient_name "
        "from recordings r join visits v on v.id = r.visit_id "
        "left join patients p on p.id = v.patient_id where v.user_id = %s "
    )
    params: tuple = (user_id,)
    if visit_id is not None:
        query += "and v.id = %s "
        params += (visit_id,)
    with connect() as conn:
        return conn.execute(query + "order by v.created_at desc limit 1", params).fetchone()


def recording_keys(user_id: int) -> list[str]:
    """File-storage keys of all recordings under this caregiver (to delete the files too)."""
    with connect() as conn:
        rows = conn.execute(
            "select r.storage_key from recordings r join visits v on v.id = r.visit_id "
            "where v.user_id = %s and r.storage_key is not null",
            (user_id,),
        ).fetchall()
    return [r["storage_key"] for r in rows]


def list_visits(user_id: int, limit: int = 10) -> list[dict]:
    with connect() as conn:
        return conn.execute(
            "select v.id, v.created_at, v.summary_text, p.name as patient_name "
            "from visits v left join patients p on p.id = v.patient_id "
            "where v.user_id = %s order by v.created_at desc limit %s",
            (user_id, limit),
        ).fetchall()


def get_visit(user_id: int, visit_id: int) -> dict | None:
    with connect() as conn:
        return conn.execute(
            "select v.*, p.name as patient_name from visits v "
            "left join patients p on p.id = v.patient_id where v.user_id = %s and v.id = %s",
            (user_id, visit_id),
        ).fetchone()


def save_chunks(
    visit_id: int, user_id: int, patient_id: int, chunks: list[str], embeddings: list[list[float]]
) -> None:
    with connect() as conn:
        with conn.cursor() as cur:
            cur.executemany(
                "insert into visit_chunks (visit_id, user_id, patient_id, content, embedding) "
                "values (%s, %s, %s, %s, %s::vector)",
                [(visit_id, user_id, patient_id, c, vector(e)) for c, e in zip(chunks, embeddings)],
            )


def search_chunks(patient_id: int, embedding: list[float], limit: int = 4) -> list[dict]:
    """Closest pieces of ONE patient's visits (cosine distance: 0 = same, 2 = opposite)."""
    with connect() as conn:
        return conn.execute(
            "select c.content, c.embedding <=> %s::vector as distance, v.created_at "
            "from visit_chunks c join visits v on v.id = c.visit_id "
            "where c.patient_id = %s order by distance limit %s",
            (vector(embedding), patient_id, limit),
        ).fetchall()
