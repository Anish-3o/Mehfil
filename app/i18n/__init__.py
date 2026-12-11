"""Translations.

Summaries, answers and prescription readings are written by the AI in any
supported language. The bot's fixed messages live in one file per language
(en.py, hi.py). A language without its own file falls back to English.

To add Tamil: copy hi.py to ta.py, translate the values (keep the {placeholders}),
and add it to STRINGS below. Tests check that keys and placeholders match English.
"""

from app.i18n.en import EN
from app.i18n.hi import HI
from app.i18n.languages import LANGUAGE_MENU, LANGUAGES, language_rows, menu_lines

STRINGS: dict[str, dict[str, str]] = {"en": EN, "hi": HI}

__all__ = ["LANGUAGES", "LANGUAGE_MENU", "STRINGS", "language_name", "language_rows", "menu_lines", "t"]


def t(lang: str | None, key: str, **kwargs: str) -> str:
    """Get a bot message in the user's language, falling back to English."""
    text = STRINGS.get(lang or "en", {}).get(key) or EN[key]
    return text.format(**kwargs) if kwargs else text


def language_name(code: str | None) -> str:
    return LANGUAGES.get(code or "en", ("English", "English"))[1]
