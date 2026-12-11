"""Medicine schedules: cleaning up what the AI returns, reminder times, and which
reminder slot is due. Pure logic, easy to test."""

import re
from datetime import date, datetime, time, timedelta

SLOTS = ("morning", "afternoon", "evening", "night")
FOOD = ("before", "after", "with")


def _half_hours(start_hour: int, end_hour: int) -> list[str]:
    return [f"{h:02d}:{m:02d}" for h in range(start_hour, end_hour + 1) for m in (0, 30)
            if not (h == end_hour and m == 30)]


# Choices shown when a user changes a reminder time (max 10 rows in a WhatsApp list).
TIME_CHOICES: dict[str, list[str]] = {
    "morning": _half_hours(6, 10),
    "afternoon": _half_hours(12, 16),
    "evening": _half_hours(16, 20),
    "night": _half_hours(19, 23),
}


def parse_clock(value: str) -> time | None:
    match = re.fullmatch(r"(\d{1,2}):(\d{2})", str(value or "").strip())
    if not match:
        return None
    hour, minute = int(match.group(1)), int(match.group(2))
    return time(hour, minute) if hour < 24 and minute < 60 else None


def merge_times(defaults: dict[str, time], overrides: dict | None) -> dict[str, time]:
    """Default reminder times, replaced by the user's own choices where they made one."""
    merged = dict(defaults)
    for slot, value in (overrides or {}).items():
        parsed = parse_clock(value)
        if slot in SLOTS and parsed:
            merged[slot] = parsed
    return merged


def _duration_days(value) -> int | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        days = int(value)
    else:
        match = re.search(r"\d+", str(value or ""))
        if not match:
            return None
        days = int(match.group())
    return days if 0 < days <= 365 else None


def normalize_medicines(raw) -> list[dict]:
    """Keep only well-formed medicines with known slot and food values."""
    medicines: list[dict] = []
    for item in raw or []:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        given = {str(s).strip().lower() for s in item.get("slots") or []}
        food = str(item.get("food") or "").strip().lower()
        medicines.append({
            "name": name[:80],
            "dose": str(item.get("dose") or "").strip()[:60],
            "slots": [slot for slot in SLOTS if slot in given],
            "food": food if food in FOOD else None,
            "duration_days": _duration_days(item.get("duration_days")),
            "notes": str(item.get("notes") or "").strip()[:120],
        })
    return medicines


def remindable(medicines: list[dict]) -> list[dict]:
    """Medicines with at least one fixed time of day (not 'only when needed')."""
    return [m for m in medicines if m["slots"]]


def end_date(start: date, duration_days: int | None) -> date | None:
    return start + timedelta(days=duration_days - 1) if duration_days else None


def due_slot(now: datetime, times: dict[str, time], window_minutes: int) -> str | None:
    """Which slot's reminder should go out now? Reminders are sent any time
    within `window_minutes` after the slot time, so a late scheduler still works."""
    for slot in SLOTS:
        if slot not in times:
            continue
        start = datetime.combine(now.date(), times[slot], tzinfo=now.tzinfo)
        if start <= now < start + timedelta(minutes=window_minutes):
            return slot
    return None
