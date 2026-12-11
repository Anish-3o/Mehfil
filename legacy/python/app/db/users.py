"""Caregivers (the WhatsApp users), family links, duplicate-message checks and daily usage."""

from datetime import date

from app.db.connection import connect, jsonb

_USER_COLUMNS = {"name", "language", "step", "consent", "family_wa_id", "family_join_code",
                 "family_language", "reminder_times", "pending"}
_JSON_COLUMNS = {"reminder_times", "pending"}


def mark_processed(message_id: str) -> bool:
    """True the first time we see this message ID, False for repeats."""
    with connect() as conn:
        row = conn.execute(
            "insert into processed_messages (message_id) values (%s) "
            "on conflict do nothing returning message_id",
            (message_id,),
        ).fetchone()
    return row is not None


def cleanup_processed(older_than_days: int = 2) -> None:
    with connect() as conn:
        conn.execute(
            "delete from processed_messages where created_at < now() - make_interval(days => %s)",
            (older_than_days,),
        )


def get_or_create_user(wa_id: str) -> tuple[dict, bool]:
    with connect() as conn:
        row = conn.execute("select * from users where wa_id = %s", (wa_id,)).fetchone()
        if row:
            return row, False
        row = conn.execute(
            "insert into users (wa_id) values (%s) "
            "on conflict (wa_id) do update set wa_id = excluded.wa_id returning *",
            (wa_id,),
        ).fetchone()
    return row, True


def update_user(user_id: int, **fields) -> None:
    fields = {k: v for k, v in fields.items() if k in _USER_COLUMNS}
    if not fields:
        return
    assignments = ", ".join(f"{column} = %s" for column in fields)
    values = [jsonb(v) if k in _JSON_COLUMNS and v is not None else v for k, v in fields.items()]
    with connect() as conn:
        conn.execute(f"update users set {assignments} where id = %s", (*values, user_id))


def find_user_by_join_code(code: str) -> dict | None:
    with connect() as conn:
        return conn.execute("select * from users where family_join_code = %s", (code,)).fetchone()


def link_family(user_id: int, family_wa_id: str) -> None:
    with connect() as conn:
        conn.execute(
            "update users set family_wa_id = %s, family_join_code = null where id = %s",
            (family_wa_id, user_id),
        )


def set_family_language(family_wa_id: str, language: str) -> int:
    """Set the language for every caregiver this family member is linked to. Returns how many."""
    with connect() as conn:
        rows = conn.execute(
            "update users set family_language = %s where family_wa_id = %s returning id",
            (language, family_wa_id),
        ).fetchall()
    return len(rows)


def delete_user_data(wa_id: str) -> None:
    """Delete the user (everything else cascades) and unlink them as anyone's family member."""
    with connect() as conn:
        conn.execute("delete from users where wa_id = %s", (wa_id,))
        conn.execute("update users set family_wa_id = null where family_wa_id = %s", (wa_id,))


def bump_usage(user_id: int, day: date) -> int:
    """Count one more AI-powered request for today. Returns today's total."""
    with connect() as conn:
        row = conn.execute(
            "insert into usage (user_id, day, count) values (%s, %s, 1) "
            "on conflict (user_id, day) do update set count = usage.count + 1 returning count",
            (user_id, day),
        ).fetchone()
    return row["count"]
