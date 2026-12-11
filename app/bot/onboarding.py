"""First-time setup by chat, for the CAREGIVER:
language -> consent -> caregiver's name -> who they look after (one or more people)
-> another family member? -> done.

Later, ADD PERSON uses the "add_patient" step to add one more person.
Users can tap buttons or type (1/2, yes/no, haan/nahi). Pure logic, easy to test.
"""

import re
import secrets
from dataclasses import dataclass, field

from app.bot.replies import Reply
from app.i18n import LANGUAGE_MENU, LANGUAGES, language_rows, t

YES_WORDS = {"1", "yes", "y", "haan", "han", "ha", "haa", "हाँ", "हां", "ok", "okay"}
NO_WORDS = {"2", "no", "n", "nahi", "nahin", "नहीं", "नही"}

# No 0/O or 1/I, so codes are easy to read aloud and type.
_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

_NAME_PREFIXES = re.compile(
    r"^(my name is|i am|i'm|this is|mera naam|मेरा नाम|मैं)\s+", re.IGNORECASE
)
_NAME_SUFFIXES = re.compile(r"\s+(hai|hoon|hu|है|हूँ|हूं)$", re.IGNORECASE)


MAX_PATIENTS = 10  # a WhatsApp list menu shows at most 10 rows

DONE_WORDS = {"done", "that's all", "thats all", "bas", "बस", "no", "n", "nahi", "नहीं", "2"}
ADD_WORDS = {"add", "add another", "another", "1", "yes", "haan", "हाँ"}


@dataclass
class OnboardingResult:
    updates: dict = field(default_factory=dict)  # columns to save on the user
    replies: list[Reply] = field(default_factory=list)  # messages to send back
    new_patient: str | None = None  # a person to add to the caregiver's list


def new_join_code(length: int = 6) -> str:
    return "".join(secrets.choice(_CODE_ALPHABET) for _ in range(length))


def welcome_reply() -> Reply:
    return Reply(
        text=t("en", "welcome"),
        list_rows=language_rows("lang"),
        list_button=t("en", "choose_language"),
    )


def clean_spoken_name(text: str) -> str:
    """'My name is Ramesh.' -> 'Ramesh'  (for names sent as a voice note)."""
    name = text.strip().strip(".,!?।")
    name = _NAME_PREFIXES.sub("", name)
    name = _NAME_SUFFIXES.sub("", name)
    return name.strip().strip(".,!?।")[:60]


def _yes_no(lang: str, text: str) -> Reply:
    return Reply(text=text, buttons=[("yes", t(lang, "btn_yes")), ("no", t(lang, "btn_no"))])


def _answer(text: str) -> str | None:
    word = text.strip().lower().rstrip(".!")
    if word in YES_WORDS:
        return "yes"
    if word in NO_WORDS:
        return "no"
    return None


def _language_choice(text: str) -> str | None:
    text = text.strip()
    if text.startswith("lang:") and text[5:] in LANGUAGES:
        return text[5:]
    if text in LANGUAGE_MENU:
        return LANGUAGE_MENU[text]
    lowered = text.lower()
    for code, (label, english) in LANGUAGES.items():
        if lowered in (label.lower(), english.lower()):
            return code
    return None


def handle(user: dict, text: str, patient_count: int = 0) -> OnboardingResult:
    """`text` is what the user typed, or the id of the button they tapped.
    `patient_count` is how many people the caregiver has already added."""
    step = user.get("step", "language")
    lang = user.get("language") or "en"
    text = text.strip()

    if step == "language":
        code = _language_choice(text)
        if not code:
            return OnboardingResult(replies=[welcome_reply()])
        if user.get("consent") and user.get("name"):
            # Existing user who just changed language: no need to repeat setup.
            return OnboardingResult(
                updates={"language": code, "step": "done"}, replies=[Reply(t(code, "done"))]
            )
        return OnboardingResult(
            updates={"language": code, "step": "consent"},
            replies=[_yes_no(code, t(code, "consent_ask"))],
        )

    if step == "consent":
        answer = _answer(text)
        if answer == "yes":
            return OnboardingResult(
                updates={"consent": True, "step": "name"}, replies=[Reply(t(lang, "name_ask"))]
            )
        if answer == "no":
            return OnboardingResult(replies=[_yes_no(lang, t(lang, "consent_declined"))])
        return OnboardingResult(replies=[_yes_no(lang, t(lang, "consent_ask"))])

    if step == "name":
        name = text[:60]
        if not name:
            return OnboardingResult(replies=[Reply(t(lang, "name_ask"))])
        return OnboardingResult(
            updates={"name": name, "step": "patient"}, replies=[Reply(t(lang, "patient_ask"))]
        )

    if step in ("patient", "add_patient"):
        name = text[:40]
        if not name or name.lower() in ("yes", "no", "add", "done") or name.startswith("lang:"):
            return OnboardingResult(replies=[Reply(t(lang, "patient_ask"))])
        if patient_count >= MAX_PATIENTS:
            return OnboardingResult(updates={"step": "done"}, replies=[Reply(t(lang, "too_many_patients"))])
        if step == "add_patient":  # added later with ADD PERSON
            return OnboardingResult(
                updates={"step": "done"}, new_patient=name,
                replies=[Reply(t(lang, "patient_added_later", name=name))],
            )
        return OnboardingResult(
            updates={"step": "more_patients"}, new_patient=name,
            replies=[_more_patients(lang, name)],
        )

    if step == "more_patients":
        word = text.strip().lower()
        if word in ("add", *ADD_WORDS):
            return OnboardingResult(updates={"step": "patient"}, replies=[Reply(t(lang, "patient_ask"))])
        if word in DONE_WORDS:
            return OnboardingResult(
                updates={"step": "family"},
                replies=[_yes_no(lang, t(lang, "family_ask", name=user.get("name") or ""))],
            )
        return OnboardingResult(replies=[_more_patients(lang, "")])

    if step == "family":
        answer = _answer(text)
        if answer == "yes":
            code = new_join_code()
            return OnboardingResult(
                updates={"family_join_code": code, "step": "done"},
                replies=[Reply(t(lang, "family_code", code=code)), Reply(t(lang, "done"))],
            )
        if answer == "no":
            return OnboardingResult(updates={"step": "done"}, replies=[Reply(t(lang, "done"))])
        return OnboardingResult(
            replies=[_yes_no(lang, t(lang, "family_ask", name=user.get("name") or ""))]
        )

    return OnboardingResult()


def _more_patients(lang: str, name: str) -> Reply:
    text = t(lang, "patient_added", name=name) if name else t(lang, "more_patients_q")
    return Reply(text, buttons=[("add", t(lang, "btn_add_another")), ("done", t(lang, "btn_done"))])
