"""Turn Meta's webhook JSON into simple message objects."""

from dataclasses import dataclass

MEDIA_TYPES = ("audio", "image", "document", "video", "sticker")


@dataclass
class IncomingMessage:
    id: str
    wa_id: str  # sender's WhatsApp ID (phone number)
    type: str  # "text", "audio", "image", ...
    text: str | None = None
    button_id: str | None = None  # id of a tapped button / list row / template quick reply
    media_id: str | None = None
    mime_type: str | None = None
    profile_name: str | None = None


def parse_webhook(payload: dict) -> list[IncomingMessage]:
    """Return incoming user messages. Status updates (sent/delivered/read) are ignored."""
    messages: list[IncomingMessage] = []
    for entry in payload.get("entry", []):
        for change in entry.get("changes", []):
            value = change.get("value", {})
            names = {
                c.get("wa_id"): c.get("profile", {}).get("name")
                for c in value.get("contacts", [])
            }
            for msg in value.get("messages", []):
                sender = msg.get("from")
                if not sender or not msg.get("id"):
                    # Newer payloads may identify some users by a business-scoped user ID.
                    # Check Meta's webhook docs and extend this if you need to support that.
                    continue
                mtype = msg.get("type", "unknown")
                parsed = IncomingMessage(
                    id=msg["id"], wa_id=sender, type=mtype, profile_name=names.get(sender)
                )
                if mtype == "text":
                    parsed.text = msg.get("text", {}).get("body", "")
                elif mtype in MEDIA_TYPES:
                    media = msg.get(mtype, {})
                    parsed.media_id = media.get("id")
                    parsed.mime_type = media.get("mime_type")
                    # An audio file shared from the phone's recorder app arrives as a document.
                    if mtype == "document" and (parsed.mime_type or "").startswith("audio/"):
                        parsed.type = "audio"
                    if mtype == "document" and (parsed.mime_type or "").startswith("image/"):
                        parsed.type = "image"
                elif mtype == "button":  # quick reply on a template message
                    button = msg.get("button", {})
                    parsed.type = "text"
                    parsed.text = button.get("text", "")
                    parsed.button_id = button.get("payload") or None
                elif mtype == "interactive":  # reply button or list row
                    inter = msg.get("interactive", {})
                    reply = inter.get("button_reply") or inter.get("list_reply") or {}
                    parsed.type = "text"
                    parsed.text = reply.get("title", "")
                    parsed.button_id = reply.get("id") or None
                messages.append(parsed)
    return messages
