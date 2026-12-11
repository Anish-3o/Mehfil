"""Talk to the WhatsApp Cloud API: text, buttons, lists, audio, templates and media."""

import re

import httpx

from app.core.config import get_settings

MAX_TEXT = 4096  # WhatsApp text message limit

AUDIO_EXTENSIONS = {"audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/amr": "amr"}


def _headers() -> dict:
    return {"Authorization": f"Bearer {get_settings().whatsapp_token}"}


def _send(to: str, message: dict) -> dict:
    s = get_settings()
    response = httpx.post(
        f"{s.graph_base_url}/{s.phone_number_id}/messages",
        headers=_headers(),
        json={"messaging_product": "whatsapp", "recipient_type": "individual", "to": to, **message},
        timeout=30,
    )
    response.raise_for_status()
    return response.json()


def send_text(to: str, body: str) -> None:
    for start in range(0, len(body), MAX_TEXT):
        _send(to, {"type": "text", "text": {"body": body[start : start + MAX_TEXT]}})


def send_buttons(to: str, body: str, buttons: list[tuple[str, str]]) -> None:
    """Up to 3 tap buttons. Button titles are cut to 20 characters."""
    _send(to, {
        "type": "interactive",
        "interactive": {
            "type": "button",
            "body": {"text": body[:1024]},
            "action": {
                "buttons": [
                    {"type": "reply", "reply": {"id": bid[:256], "title": title[:20]}}
                    for bid, title in buttons[:3]
                ]
            },
        },
    })


def send_list(to: str, body: str, button_label: str, rows: list[tuple[str, str, str]]) -> None:
    """A menu with up to 10 rows, opened by tapping `button_label`."""
    _send(to, {
        "type": "interactive",
        "interactive": {
            "type": "list",
            "body": {"text": body[:1024]},
            "action": {
                "button": button_label[:20],
                "sections": [{
                    "title": "Options",
                    "rows": [_list_row(rid, title, desc) for rid, title, desc in rows[:10]],
                }],
            },
        },
    })


def _list_row(row_id: str, title: str, description: str) -> dict:
    row = {"id": row_id[:200], "title": title[:24]}
    if description:  # optional; an empty description is rejected
        row["description"] = description[:72]
    return row


def send_template(
    to: str, name: str, language: str, params: list[str], quick_reply_payloads: list[str] | None = None
) -> None:
    """Template messages are needed for anything WE start (like reminders),
    because free-form messages only work within 24 hours of the user's last message."""
    clean = [re.sub(r"\s+", " ", p).strip()[:1000] or "-" for p in params]  # no newlines allowed
    components: list[dict] = [{"type": "body", "parameters": [{"type": "text", "text": p} for p in clean]}]
    for index, payload in enumerate(quick_reply_payloads or []):
        components.append({
            "type": "button",
            "sub_type": "quick_reply",
            "index": str(index),
            "parameters": [{"type": "payload", "payload": payload}],
        })
    _send(to, {
        "type": "template",
        "template": {"name": name, "language": {"code": language}, "components": components},
    })


def upload_media(data: bytes, mime_type: str, filename: str) -> str:
    s = get_settings()
    response = httpx.post(
        f"{s.graph_base_url}/{s.phone_number_id}/media",
        headers=_headers(),
        data={"messaging_product": "whatsapp", "type": mime_type},
        files={"file": (filename, data, mime_type)},
        timeout=60,
    )
    response.raise_for_status()
    return response.json()["id"]


def send_audio(to: str, data: bytes, mime_type: str) -> None:
    """OGG/Opus audio shows up like a normal WhatsApp voice note."""
    base = mime_type.split(";")[0].strip()
    media_id = upload_media(data, base, f"audio.{AUDIO_EXTENSIONS.get(base, 'ogg')}")
    _send(to, {"type": "audio", "audio": {"id": media_id}})


def download_media(media_id: str) -> tuple[bytes, str]:
    """Step 1: ask Meta for the file URL. Step 2: download it (also needs the token)."""
    s = get_settings()
    with httpx.Client(headers=_headers(), timeout=60) as client:
        info = client.get(f"{s.graph_base_url}/{media_id}")
        info.raise_for_status()
        meta = info.json()
        file = client.get(meta["url"])
        file.raise_for_status()
    return file.content, meta.get("mime_type", "application/octet-stream")
