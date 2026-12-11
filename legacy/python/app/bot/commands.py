"""Text commands a user can send (in English, Hinglish or Hindi)."""

from app.features import people, reminder_times, reminders, visits
from app.i18n import t
from app.services import whatsapp

# Word the user sends -> command name
COMMANDS: dict[str, str] = {}
for name, words in {
    "help": {"HELP", "MENU", "?"},
    "listen": {"LISTEN", "RECORDING", "SUNO", "सुनो", "सुनाओ"},
    "visits": {"MY VISITS", "VISITS"},
    "medicines": {"MEDICINES", "MEDICINE", "MY MEDICINES", "DAWAI", "दवाई", "दवाइयाँ"},
    "times": {"TIMES", "REMINDER TIMES", "TIME", "SAMAY", "समय"},
    "stop": {"STOP REMINDERS", "STOP REMINDER"},
    "taken": {"GIVEN", "✅ GIVEN", "TAKEN", "✅ TAKEN", "DE DI", "DE DIYA", "दे दी", "दे दिया", "ले ली", "ले लिया"},
    "add_person": {"ADD PERSON", "ADD", "ADD PATIENT", "ADD FAMILY", "जोड़ें"},
}.items():
    COMMANDS.update({word: name for word in words})

# These work even before setup is finished
DELETE_WORDS = {"DELETE MY DATA"}
LANGUAGE_WORDS = {"LANGUAGE", "BHASHA", "भाषा"}


def match(text: str) -> str | None:
    return COMMANDS.get(text.strip().upper())


def run(name: str, user: dict) -> None:
    if name == "help":
        whatsapp.send_text(user["wa_id"], t(user.get("language"), "help"))
    elif name == "listen":
        visits.send_recording(user, None)
    elif name == "visits":
        visits.send_visit_list(user)
    elif name == "medicines":
        reminders.send_medicines(user)
    elif name == "times":
        reminder_times.show_slots(user)
    elif name == "stop":
        reminders.stop(user)
    elif name == "taken":
        reminders.mark_taken(user, None)
    elif name == "add_person":
        people.start_adding(user)
 
 