"""Turn summaries and medicine lists into easy-to-scan WhatsApp messages."""

from datetime import time

from app.i18n import t
from app.domain.medicines import SLOTS

SLOT_EMOJI = {"morning": "☀️", "afternoon": "🌤️", "evening": "🌇", "night": "🌙"}


def format_time(value: time) -> str:
    hour = value.hour % 12 or 12
    return f"{hour}:{value.minute:02d} {'AM' if value.hour < 12 else 'PM'}"


def medicine_line(med: dict, lang: str) -> str:
    line = f"• {med['name']}"
    if med.get("dose"):
        line += f" ({med['dose']})"
    extras = []
    if med.get("food"):
        extras.append(t(lang, f"food_{med['food']}"))
    if med.get("duration_days"):
        extras.append(t(lang, "days", n=str(med["duration_days"])))
    if med.get("notes"):
        extras.append(med["notes"])
    if extras:
        line += " – " + ", ".join(extras)
    return line


def format_schedule(meds: list[dict], lang: str, times: dict[str, time]) -> str:
    """Group medicines by time of day:

    ☀️ Morning (8:00 AM)
    • Metformin (500 mg) – after food, 30 days
    """
    blocks = []
    for slot in SLOTS:
        in_slot = [m for m in meds if slot in m["slots"]]
        if in_slot:
            heading = f"{SLOT_EMOJI[slot]} {t(lang, 'slot_' + slot)}"
            if slot in times:
                heading += f" ({format_time(times[slot])})"
            blocks.append(heading + "\n" + "\n".join(medicine_line(m, lang) for m in in_slot))
    other = [m for m in meds if not m["slots"]]
    if other:
        blocks.append(
            f"🔹 {t(lang, 'slot_other')}\n" + "\n".join(medicine_line(m, lang) for m in other)
        )
    return "\n\n".join(blocks)


def _items(summary: dict, key: str) -> list[str]:
    value = summary.get(key) or []
    if isinstance(value, str):
        value = [value]
    return [str(v).strip() for v in value if str(v).strip()]


def render_visit_card(
    summary: dict, meds: list[dict], lang: str, times: dict[str, time], name: str = ""
) -> str:
    sections = [t(lang, "summary_header", name=name)]
    if meds:
        sections.append(f"💊 {t(lang, 'sec_medicines')}\n\n" + format_schedule(meds, lang, times))
    for key, emoji, label in (("food_advice", "🍽️", "sec_food"), ("tests", "🧪", "sec_tests")):
        items = _items(summary, key)
        if items:
            sections.append(f"{emoji} {t(lang, label)}\n" + "\n".join(f"• {i}" for i in items))
    next_visit = str(summary.get("next_visit") or "").strip()
    if next_visit and next_visit.lower() not in ("null", "none"):
        sections.append(f"📅 {t(lang, 'sec_next_visit')}: {next_visit}")
    for key, emoji, label in (("other_instructions", "📌", "sec_other"), ("unclear", "❓", "sec_unclear")):
        items = _items(summary, key)
        if items:
            sections.append(f"{emoji} {t(lang, label)}\n" + "\n".join(f"• {i}" for i in items))
    if len(sections) == 1:  # nothing structured came back: use the plain summary
        sections.append(str(summary.get("summary_text") or ""))
    return "\n\n".join(sections) + t(lang, "footer")


def reminder_times_text(slots: set[str], lang: str, times: dict[str, time]) -> str:
    return "\n".join(
        f"{SLOT_EMOJI[s]} {t(lang, 'slot_' + s)} – {format_time(times[s])}"
        for s in SLOTS
        if s in slots and s in times
    )


def medicines_short_text(rows: list[dict], lang: str) -> str:
    """One line for a reminder template: 'Metformin 500 mg (after food), Amlodipine'."""
    parts = []
    for row in rows:
        part = row["name"] + (f" {row['dose']}" if row.get("dose") else "")
        if row.get("food"):
            part += f" ({t(lang, 'food_' + row['food'])})"
        parts.append(part)
    return ", ".join(parts)
