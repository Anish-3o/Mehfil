"""Where doctor-visit recordings are kept.

STORAGE_BACKEND=postgres  (default) audio goes into the recordings table. Simple, no extra
                          service, but Neon's free storage fills after a few hundred visits.
STORAGE_BACKEND=supabase  audio goes into a private Supabase Storage bucket; the database
                          only keeps the file's key. Use this when you have real users.
"""

import httpx

from app import db
from app.core.config import get_settings

_EXTENSIONS = {"audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/amr": "amr"}


def _base_mime(mime_type: str) -> str:
    return mime_type.split(";")[0].strip()


def _supabase_headers(extra: dict | None = None) -> dict:
    key = get_settings().supabase_service_key
    return {"Authorization": f"Bearer {key}", "apikey": key, **(extra or {})}


def _object_url(key: str) -> str:
    s = get_settings()
    return f"{s.supabase_url}/storage/v1/object/{s.supabase_bucket}/{key}"


def save_recording(user_id: int, visit_id: int, audio: bytes, mime_type: str) -> None:
    if get_settings().storage_backend == "supabase":
        key = f"{user_id}/{visit_id}.{_EXTENSIONS.get(_base_mime(mime_type), 'ogg')}"
        response = httpx.post(
            _object_url(key),
            headers=_supabase_headers({"Content-Type": _base_mime(mime_type), "x-upsert": "true"}),
            content=audio,
            timeout=60,
        )
        response.raise_for_status()
        db.save_recording(visit_id, None, mime_type, key)
    else:
        db.save_recording(visit_id, audio, mime_type, None)


def load_recording(user_id: int, visit_id: int | None = None) -> dict | None:
    """Returns {"audio", "mime_type", "visit_id", "created_at", "patient_name"} or None."""
    row = db.get_recording(user_id, visit_id)
    if not row:
        return None
    if row.get("storage_key"):
        response = httpx.get(_object_url(row["storage_key"]), headers=_supabase_headers(), timeout=60)
        response.raise_for_status()
        audio = response.content
    else:
        audio = bytes(row["audio"])
    return {"audio": audio, "mime_type": row["mime_type"], "visit_id": row["visit_id"],
            "created_at": row["created_at"], "patient_name": row.get("patient_name")}


def delete_user_recordings(user_id: int) -> None:
    """Delete stored files before the user's database rows are deleted."""
    keys = db.recording_keys(user_id)
    if not keys:
        return
    s = get_settings()
    response = httpx.request(
        "DELETE",
        f"{s.supabase_url}/storage/v1/object/{s.supabase_bucket}",
        headers=_supabase_headers({"Content-Type": "application/json"}),
        json={"prefixes": keys},
        timeout=60,
    )
    response.raise_for_status()
