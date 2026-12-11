"""A reply the bot wants to send: plain text, or text with tap buttons / a list menu."""

from dataclasses import dataclass


@dataclass
class Reply:
    text: str
    buttons: list[tuple[str, str]] | None = None  # (id, title), max 3
    list_rows: list[tuple[str, str, str]] | None = None  # (id, title, description), max 10
    list_button: str | None = None  # label of the button that opens the list
