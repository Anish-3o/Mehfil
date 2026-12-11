"""Each user can pick their own reminder time for morning / afternoon / evening / night.

TIMES → list of the four slots → tap one → list of times → tap one → saved.
"""

from datetime import time

from app import db
from app.bot.replies import Reply
from app.bot.send import send_reply
from app.core.config import get_settings
from app.domain.formatting import SLOT_EMOJI, format_time
from app.domain.medicines import SLOTS, TIME_CHOICES, merge_times, parse_clock
from app.i18n import t
from app.services import whatsapp


def user_times(user: dict) -> dict[str, time]:
    """The default times, with this user's own choices on top."""
    return merge_times(get_settings().reminder_times, user.get("reminder_times"))


def show_slots(user: dict) -> None:
    lang = user.get("language") or "en"
    times = user_times(user)
    rows = [
        (f"times:{slot}", f"{SLOT_EMOJI[slot]} {t(lang, 'slot_' + slot)} – {format_time(times[slot])}",
         t(lang, "times_tap"))
        for slot in SLOTS
    ]
    send_reply(user["wa_id"], Reply(t(lang, "times_title"), list_rows=rows, list_button=t(lang, "times_button")))


def show_choices(user: dict, slot: str) -> None:
    if slot not in SLOTS:
        raise ValueError(slot)
    lang = user.get("language") or "en"
    rows = [(f"settime:{slot}:{clock}", format_time(parse_clock(clock)), "") for clock in TIME_CHOICES[slot]]
    send_reply(user["wa_id"], Reply(
        t(lang, "times_pick", slot=t(lang, "slot_" + slot)), list_rows=rows, list_button=t(lang, "times_choose")
    ))


def set_time(user: dict, slot: str, clock: str) -> None:
    if slot not in SLOTS or clock not in TIME_CHOICES[slot]:
        raise ValueError(f"{slot}:{clock}")
    lang = user.get("language") or "en"
    chosen = dict(user.get("reminder_times") or {})
    chosen[slot] = clock
    db.update_user(user["id"], reminder_times=chosen)
    whatsapp.send_text(
        user["wa_id"], t(lang, "time_set", slot=t(lang, "slot_" + slot), time=format_time(parse_clock(clock)))
    )
