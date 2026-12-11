"""What happens when a user taps a button or a list row.

Button ids look like:
  replay:12                    play visit 12's recording
  visit:12                     show visit 12 again
  remind_on:prescription:5     turn on reminders for prescription 5
  remind_off:visit:12          discard visit 12's medicines
  taken:40                     reminder 40 was taken
  times:morning                choose a new morning time
  settime:morning:07:30        save it
  for:3                        the waiting voice note / photo / question is for patient 3
"""

import logging

from app.features import people, reminder_times, reminders, visits
from app.features.dispatch import run_for_patient
from app.i18n import t
from app.services import whatsapp

log = logging.getLogger(__name__)

SOURCES = {"visit", "prescription"}


def handle(user: dict, action: str) -> None:
    kind, _, rest = action.partition(":")
    try:
        if kind == "replay":
            visits.send_recording(user, int(rest))
        elif kind == "visit":
            visits.send_visit(user, int(rest))
        elif kind in ("remind_on", "remind_off"):
            source, _, source_id = rest.partition(":")
            if source not in SOURCES:
                raise ValueError(action)
            if kind == "remind_on":
                reminders.activate(user, source, int(source_id))
            else:
                reminders.discard(user, source, int(source_id))
        elif kind == "taken":
            reminders.mark_taken(user, int(rest))
        elif kind == "times":
            reminder_times.show_choices(user, rest)
        elif kind == "settime":
            slot, _, clock = rest.partition(":")
            reminder_times.set_time(user, slot, clock)
        elif kind == "for":
            if chosen := people.take_pending(user, int(rest)):
                run_for_patient(user, *chosen)
        else:
            raise ValueError(action)
    except ValueError:
        log.warning("Unknown or invalid button %r", action)
        whatsapp.send_text(user["wa_id"], t(user.get("language"), "help"))
