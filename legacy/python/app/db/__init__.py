"""Database access (PostgreSQL + pgvector), split by topic.

Use it as `from app import db` and call `db.save_visit(...)`. Calling through
the package (not importing single functions) keeps the code easy to test.
"""

from app.db.medicines import (
    activate_medicines,
    active_medicines,
    discard_medicines,
    save_medicines,
    save_prescription,
    stop_reminders,
)
from app.db.patients import add_patient, get_patient, list_patients
from app.db.reminders import (
    active_reminder_rows,
    claim_reminder,
    mark_family_notified,
    mark_reminder_sent,
    mark_taken,
    missed_doses,
    release_reminder,
)
from app.db.users import (
    bump_usage,
    cleanup_processed,
    delete_user_data,
    find_user_by_join_code,
    get_or_create_user,
    link_family,
    mark_processed,
    set_family_language,
    update_user,
)
from app.db.visits import (
    get_recording,
    get_visit,
    list_visits,
    recording_keys,
    save_chunks,
    save_recording,
    save_visit,
    search_chunks,
)

__all__ = [
    "activate_medicines", "active_medicines", "active_reminder_rows", "add_patient", "bump_usage",
    "claim_reminder", "get_patient", "list_patients",
    "cleanup_processed", "delete_user_data", "discard_medicines", "find_user_by_join_code",
    "get_or_create_user", "get_recording", "get_visit", "link_family", "list_visits",
    "mark_family_notified", "mark_processed", "mark_reminder_sent", "mark_taken", "missed_doses",
    "recording_keys", "release_reminder", "save_chunks", "save_medicines", "save_prescription",
    "save_recording", "save_visit", "search_chunks", "set_family_language", "stop_reminders",
    "update_user",
]
