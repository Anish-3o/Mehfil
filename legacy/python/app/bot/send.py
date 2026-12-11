"""Sending replies: text, buttons, list menus and voice notes."""

import logging

from app.bot.replies import Reply
from app.services import ai, whatsapp

log = logging.getLogger(__name__)


def send_reply(to: str, reply: Reply) -> None:
    """Send text, buttons or a list. If an interactive message fails, fall back to plain text."""
    try:
        if reply.list_rows:
            whatsapp.send_list(to, reply.text, reply.list_button or "Options", reply.list_rows)
            return
        if reply.buttons:
            whatsapp.send_buttons(to, reply.text, reply.buttons)
            return
    except Exception:
        log.exception("Interactive message failed; sending plain text instead")
    whatsapp.send_text(to, reply.text)


def send_voice(to: str, text: str) -> None:
    """Read `text` aloud as a WhatsApp voice note (OGG/Opus), with MP3 as a fallback.
    Never raises: the text version has always been sent already."""
    for fmt in ("opus", "mp3"):
        try:
            whatsapp.send_audio(to, ai.speak(text, fmt), ai.TTS_FORMATS[fmt])
            return
        except Exception:
            log.exception("Voice reply as %s failed", fmt)
