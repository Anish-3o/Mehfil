"""The languages a user can choose."""

# Language code -> (label in its own script, English name)
LANGUAGES: dict[str, tuple[str, str]] = {
    "hi": ("हिंदी", "Hindi"),
    "en": ("English", "English"),
    "ta": ("தமிழ்", "Tamil"),
    "te": ("తెలుగు", "Telugu"),
    "mr": ("मराठी", "Marathi"),
    "bn": ("বাংলা", "Bengali"),
}

# Typed menu numbers -> language code (for people who type instead of tapping)
LANGUAGE_MENU: dict[str, str] = {str(i): code for i, code in enumerate(LANGUAGES, start=1)}


def menu_lines() -> str:
    return "\n".join(
        f"{num}. {LANGUAGES[code][0]} ({LANGUAGES[code][1]})" for num, code in LANGUAGE_MENU.items()
    )


def language_rows(prefix: str) -> list[tuple[str, str, str]]:
    """Rows for a WhatsApp list menu, e.g. ids 'lang:hi' or 'famlang:hi'."""
    return [(f"{prefix}:{code}", label, english) for code, (label, english) in LANGUAGES.items()]
