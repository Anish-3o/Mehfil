"""End-to-end conversations through the router, with the database, WhatsApp and AI
replaced by in-memory fakes. Needs `httpx` installed (pip install -e ".[dev]").

The WhatsApp user is the caregiver (Priya); the people she looks after are patients.
"""

from datetime import datetime, timedelta

import pytest

pytest.importorskip("httpx")

from app import db  # noqa: E402
from app.bot import router  # noqa: E402
from app.bot.parser import IncomingMessage  # noqa: E402
from app.core import config  # noqa: E402
from app.core.clock import IST  # noqa: E402
from app.features import reminders  # noqa: E402
from app.services import ai, storage, whatsapp  # noqa: E402
from tests.fakes import FakeAI, FakeDB, FakeWhatsApp  # noqa: E402

CAREGIVER = "919800000000"
FAMILY = "919811111111"
_ids = iter(range(1, 100_000))


@pytest.fixture
def world(monkeypatch):
    monkeypatch.setenv("STORAGE_BACKEND", "postgres")
    monkeypatch.delenv("DAILY_AI_LIMIT", raising=False)
    config.get_settings.cache_clear()
    fake_db, wa, fake_ai = FakeDB(), FakeWhatsApp(), FakeAI()
    for name in db.__all__:
        monkeypatch.setattr(db, name, getattr(fake_db, name))
    for name in ("send_text", "send_buttons", "send_list", "send_template", "send_audio", "download_media"):
        monkeypatch.setattr(whatsapp, name, getattr(wa, name))
    for name in ("transcribe", "classify_voice_note", "chat_json", "chat_text", "read_prescription", "speak", "embed"):
        monkeypatch.setattr(ai, name, getattr(fake_ai, name))
    yield fake_db, wa, fake_ai
    config.get_settings.cache_clear()


def text(body, sender=CAREGIVER, button_id=None):
    return IncomingMessage(id=f"m{next(_ids)}", wa_id=sender, type="text", text=body, button_id=button_id)


def tap(button_id, sender=CAREGIVER):
    return text("", sender=sender, button_id=button_id)


def voice(sender=CAREGIVER):
    return IncomingMessage(id=f"m{next(_ids)}", wa_id=sender, type="audio", media_id="aud",
                           mime_type="audio/ogg; codecs=opus")


def photo(sender=CAREGIVER):
    return IncomingMessage(id=f"m{next(_ids)}", wa_id=sender, type="image", media_id="img", mime_type="image/jpeg")


def today_at(hour, minute):
    return datetime.combine(datetime.now(IST).date(), datetime.min.time(), tzinfo=IST).replace(hour=hour, minute=minute)


DOCTOR_SUMMARY = {
    "medicines": [
        {"name": "Metformin", "dose": "500 mg", "slots": ["morning", "night"], "food": "after", "duration_days": 30},
        {"name": "Paracetamol", "slots": [], "notes": "only when needed"},
    ],
    "food_advice": ["Less salt"], "tests": ["Sugar test"], "next_visit": "10 December",
    "other_instructions": [], "unclear": [],
    "summary_text": "Papa should take Metformin after breakfast and dinner. Less salt.",
    "summary_text_en": "Papa should take Metformin after breakfast and dinner. Less salt.",
}

PRESCRIPTION = {
    "is_prescription": True,
    "medicines": [
        {"name": "Amlodipine", "dose": "5 mg", "slots": ["morning"], "food": None, "duration_days": None},
        {"name": "Atorvastatin", "dose": "10 mg", "slots": ["night"], "food": "after", "duration_days": 5},
    ],
    "other_instructions": ["Walk 30 minutes daily"],
    "unclear": ["Second medicine name was hard to read"],
    "spoken_summary": "Give Amlodipine in the morning and Atorvastatin at night after food.",
}


def add_prescription_reminders(db, router_, fake_ai, for_patient=None):
    """Send a prescription photo (choosing a patient if asked) and confirm reminders."""
    fake_ai.prescription = PRESCRIPTION
    router_.handle_message(photo())
    if for_patient:
        router_.handle_message(tap(f"for:{db.patient_id(for_patient)}"))
    rx_id = max(db.prescriptions)
    router_.handle_message(tap(f"remind_on:prescription:{rx_id}"))
    return rx_id


# ---------- setup ----------

def test_setup_adds_caregiver_and_two_people(world):
    db, wa, _ = world
    router.handle_message(text("Hi"))
    assert wa.sent[-1][0] == "list"  # language menu

    router.handle_message(tap("lang:hi"))
    router.handle_message(tap("yes"))  # consent
    router.handle_message(text("Priya"))  # caregiver's own name
    assert db.users[CAREGIVER]["step"] == "patient"

    router.handle_message(text("Papa"))
    assert [b[0] for b in wa.last_buttons()] == ["add", "done"]
    router.handle_message(tap("add"))
    router.handle_message(text("Mummy"))
    router.handle_message(tap("done"))
    router.handle_message(tap("no"))  # no other family member

    user = db.users[CAREGIVER]
    assert (user["step"], user["name"]) == ("done", "Priya")
    assert [p["name"] for p in db.list_patients(user["id"])] == ["Papa", "Mummy"]


def test_names_by_voice_note(world):
    db, _, fake_ai = world
    router.handle_message(text("Hi"))
    db.users[CAREGIVER].update(step="name", consent=True)
    fake_ai.transcript = "My name is Priya Sharma."
    router.handle_message(voice())
    assert db.users[CAREGIVER]["name"] == "Priya Sharma"

    fake_ai.transcript = "Dadi"
    router.handle_message(voice())
    assert [p["name"] for p in db.patients.values()] == ["Dadi"]


def test_add_person_later(world):
    db, wa, _ = world
    user = db.add_ready_user()
    router.handle_message(text("add person"))
    router.handle_message(text("Mummy"))
    assert user["step"] == "done"
    assert [p["name"] for p in db.list_patients(user["id"])] == ["Papa", "Mummy"]
    assert "Added Mummy" in wa.sent[-1][2]


def test_duplicate_messages_are_handled_once(world):
    _, wa, _ = world
    msg = text("Hi")
    router.handle_message(msg)
    router.handle_message(msg)
    assert len(wa.sent) == 1


def test_delete_asks_for_confirmation(world):
    db, wa, _ = world
    db.add_ready_user()
    router.handle_message(text("delete my data"))
    assert CAREGIVER in db.users and wa.sent[-1][0] == "buttons"
    router.handle_message(tap("delete:yes"))
    assert CAREGIVER not in db.users and db.patients == {}


# ---------- who is this for? ----------

def test_one_person_needs_no_question(world):
    db, wa, fake_ai = world
    db.add_ready_user()
    fake_ai.transcript = "Doctor advice " * 10
    fake_ai.summary = DOCTOR_SUMMARY
    router.handle_message(voice())
    [visit] = db.visits.values()
    assert visit["patient_id"] == db.patient_id("Papa")
    assert not any(b[0].startswith("for:") for b in wa.buttons())


def test_two_people_asks_who_it_is_for(world):
    db, wa, fake_ai = world
    user = db.add_ready_user(patients=("Papa", "Mummy"))
    fake_ai.transcript = "Doctor advice for mummy " * 5
    fake_ai.summary = {**DOCTOR_SUMMARY, "summary_text": "Mummy should rest."}

    router.handle_message(voice())
    assert db.visits == {}
    assert [b[1] for b in wa.last_buttons()] == ["Papa", "Mummy"]
    assert user["pending"]["type"] == "audio"

    router.handle_message(tap(f"for:{db.patient_id('Mummy')}"))
    [visit] = db.visits.values()
    assert visit["patient_id"] == db.patient_id("Mummy")
    assert user["pending"] is None
    assert "Mummy's doctor visit summary" in wa.texts()
    assert "Mummy" in fake_ai.calls[0][1]  # the AI is told who the patient is


def test_question_naming_a_person_skips_the_question(world):
    db, wa, fake_ai = world
    db.add_ready_user(patients=("Papa", "Mummy"))
    db.chunks.append({"patient_id": db.patient_id("Mummy"), "content": "Avoid salt.", "created_at": datetime(2026, 11, 20)})
    fake_ai.answer = "Mummy should avoid salt."
    router.handle_message(text("Can mummy eat pickles?"))
    assert "Mummy should avoid salt." in wa.texts()
    assert not any(b[0].startswith("for:") for b in wa.buttons())


def test_unclear_question_asks_then_answers(world):
    db, wa, fake_ai = world
    db.add_ready_user(patients=("Papa", "Mummy"))
    router.handle_message(text("Can she eat rice?"))
    assert [b[1] for b in wa.last_buttons()] == ["Papa", "Mummy"]
    router.handle_message(tap(f"for:{db.patient_id('Papa')}"))
    assert "didn't mention this in Papa's" in wa.sent[-1][2]


def test_many_people_get_a_list_menu(world):
    db, wa, _ = world
    db.add_ready_user(patients=("Papa", "Mummy", "Dadi", "Nana"))
    router.handle_message(photo())
    kind, _, (_, rows) = wa.sent[-1]
    assert kind == "list" and [r[1] for r in rows] == ["Papa", "Mummy", "Dadi", "Nana"]


def test_cannot_choose_someone_elses_patient(world):
    db, wa, _ = world
    db.add_ready_user(patients=("Papa", "Mummy"))
    other = db.add_ready_user(wa_id="919822222222", patients=("Nani",))
    router.handle_message(photo())
    router.handle_message(tap(f"for:{db.patient_id('Nani')}"))
    assert "couldn't find that message" in wa.sent[-1][2]
    assert db.prescriptions == {} and other["pending"] is None


def test_no_people_added_yet(world):
    db, wa, _ = world
    db.add_ready_user(patients=())
    router.handle_message(text("Can I give paracetamol?"))
    assert "ADD PERSON" in wa.sent[-1][2]


# ---------- doctor visit ----------

def test_doctor_recording_gives_card_voice_and_buttons(world):
    db, wa, fake_ai = world
    db.add_ready_user(family=FAMILY)
    fake_ai.transcript = "Take metformin 500 after breakfast and dinner for a month. Less salt. " * 3
    fake_ai.summary = DOCTOR_SUMMARY

    router.handle_message(voice())

    [visit] = db.visits.values()
    assert visit["id"] in db.recordings
    assert len(db.medicines) == 2 and not any(m["active"] for m in db.medicines)
    texts = wa.texts()
    assert "Papa's doctor visit summary" in texts
    assert "☀️ Morning (8:00 AM)" in texts and "Metformin (500 mg) – after food, 30 days" in texts
    assert ("audio", CAREGIVER, (b"VOICE", "audio/ogg")) in wa.sent
    assert [b[0] for b in wa.buttons()] == [f"replay:{visit['id']}", f"remind_on:visit:{visit['id']}"]
    assert any(s[1] == FAMILY and "Summary of Papa's doctor visit" in s[2] for s in wa.sent)


def test_spoken_question_is_answered_not_saved(world):
    db, wa, fake_ai = world
    db.add_ready_user()
    db.chunks.append({"patient_id": db.patient_id("Papa"), "content": "Avoid salt.", "created_at": datetime(2026, 11, 20)})
    fake_ai.transcript = "Can Papa eat pickles with his food?"
    fake_ai.kind = "question"
    fake_ai.answer = "The doctor said Papa should avoid salt, and pickles are salty."
    router.handle_message(voice())
    assert db.visits == {}
    assert "avoid salt" in wa.texts()
    assert wa.kinds()[-1] == "audio"


def test_listen_again_and_visit_list(world):
    db, wa, fake_ai = world
    db.add_ready_user()
    fake_ai.transcript = "Doctor advice " * 10
    fake_ai.summary = DOCTOR_SUMMARY
    router.handle_message(voice())
    [visit_id] = db.visits

    router.handle_message(text("listen"))
    assert "Papa's doctor recording from 20 Nov 2026" in wa.sent[-2][2]
    assert wa.sent[-1] == ("audio", CAREGIVER, (b"MEDIA:aud", "audio/ogg; codecs=opus"))

    router.handle_message(text("my visits"))
    kind, _, (_, rows) = wa.sent[-1]
    assert kind == "list" and rows[0][0] == f"visit:{visit_id}" and rows[0][1] == "Papa · 20 Nov"

    router.handle_message(tap(f"visit:{visit_id}"))
    assert "Metformin" in wa.texts()


# ---------- prescriptions and reminders ----------

def test_prescription_photo_to_reminders(world):
    db, wa, fake_ai = world
    db.add_ready_user(family=FAMILY)
    fake_ai.prescription = PRESCRIPTION
    router.handle_message(photo())
    texts = wa.texts()
    assert "Papa's prescription" in texts and "☀️ Morning (8:00 AM)\n• Amlodipine (5 mg)" in texts
    assert "hard to read" in texts and "⚠️" in texts
    assert fake_ai.calls[-1] == ("read_prescription", "English", "Papa")
    [rx_id] = db.prescriptions
    assert [b[0] for b in wa.last_buttons()] == [f"remind_on:prescription:{rx_id}", f"remind_off:prescription:{rx_id}"]

    router.handle_message(tap(f"remind_on:prescription:{rx_id}"))
    assert all(m["active"] for m in db.medicines)
    msg = wa.sent[-1][2]
    assert "Reminders set for Papa" in msg and "Morning – 8:00 AM" in msg and "Night – 9:00 PM" in msg

    router.handle_message(tap(f"remind_on:prescription:{rx_id}"))
    assert "already set" in wa.sent[-1][2]


def test_wrong_prescription_reading_sets_no_reminders(world):
    db, _, fake_ai = world
    db.add_ready_user()
    fake_ai.prescription = PRESCRIPTION
    router.handle_message(photo())
    router.handle_message(tap(f"remind_off:prescription:{next(iter(db.prescriptions))}"))
    assert db.medicines == []


def test_not_a_prescription(world):
    db, wa, fake_ai = world
    db.add_ready_user()
    fake_ai.prescription = {"is_prescription": False}
    router.handle_message(photo())
    assert "doesn't look like a prescription" in wa.sent[-1][2]


def test_reminders_per_person_and_given_button(world):
    db, wa, fake_ai = world
    db.add_ready_user(family=FAMILY, patients=("Papa", "Mummy"))
    add_prescription_reminders(db, router, fake_ai, for_patient="Papa")
    add_prescription_reminders(db, router, fake_ai, for_patient="Mummy")

    router.handle_message(text("medicines"))
    assert "👤 Papa" in wa.sent[-1][2] and "👤 Mummy" in wa.sent[-1][2]

    result = reminders.run_reminders(today_at(8, 5))
    assert result == {"sent": 2, "failed": 0, "family_alerts": 0}
    templates = [s for s in wa.sent if s[0] == "template"]
    assert [t[2][2] for t in templates] == [["Priya", "Papa", "Morning", "Amlodipine 5 mg"],
                                          ["Priya", "Mummy", "Morning", "Amlodipine 5 mg"]]

    # A second scheduler run in the same window sends nothing new
    assert reminders.run_reminders(today_at(8, 20))["sent"] == 0

    # Mummy's dose was not marked given for 2 hours -> the other family member is told
    mummy_log = next(l for l in db.logs.values() if l["patient_id"] == db.patient_id("Mummy"))
    papa_payload = templates[0][2][3][0]
    router.handle_message(tap(papa_payload))
    assert "Papa got the medicine" in wa.sent[-1][2]
    for log in db.logs.values():
        log["sent_at"] = datetime.now() - timedelta(hours=2)
    result = reminders.run_reminders(today_at(11, 0))
    assert result["family_alerts"] == 1
    assert wa.sent[-1] == ("template", FAMILY, ("missed_dose_alert", "en", ["Mummy", "Morning", "Amlodipine 5 mg"], None))
    assert db.logs[mummy_log["id"]]["family_notified_at"] is not None


def test_given_by_typing(world):
    db, wa, fake_ai = world
    db.add_ready_user()
    add_prescription_reminders(db, router, fake_ai)
    reminders.run_reminders(today_at(8, 5))
    router.handle_message(text("Given"))
    assert "Papa got the medicine" in wa.sent[-1][2]


def test_no_reminders_outside_slot_times(world):
    db, _, _ = world
    db.add_ready_user()
    assert reminders.run_reminders(datetime(2026, 11, 26, 10, 0, tzinfo=IST)) == {"sent": 0, "failed": 0, "family_alerts": 0}


def test_failed_reminder_is_retried(world, monkeypatch):
    db, wa, fake_ai = world
    db.add_ready_user()
    add_prescription_reminders(db, router, fake_ai)

    def broken(*args, **kwargs):
        raise RuntimeError("template not approved")
    monkeypatch.setattr(whatsapp, "send_template", broken)
    assert reminders.run_reminders(today_at(8, 1))["failed"] == 1
    assert db.logs == {}

    monkeypatch.setattr(whatsapp, "send_template", wa.send_template)
    assert reminders.run_reminders(today_at(8, 16))["sent"] == 1


def test_user_can_change_reminder_time(world):
    db, wa, fake_ai = world
    user = db.add_ready_user()
    router.handle_message(text("times"))
    kind, _, (_, rows) = wa.sent[-1]
    assert kind == "list" and rows[0][0] == "times:morning" and "8:00 AM" in rows[0][1]
    router.handle_message(tap("times:morning"))
    router.handle_message(tap("settime:morning:07:30"))
    assert user["reminder_times"] == {"morning": "07:30"}

    add_prescription_reminders(db, router, fake_ai)
    assert "Morning – 7:30 AM" in wa.sent[-1][2]
    assert reminders.run_reminders(today_at(7, 20))["sent"] == 0
    assert reminders.run_reminders(today_at(7, 35))["sent"] == 1


def test_invalid_time_button_is_rejected(world):
    db, wa, _ = world
    user = db.add_ready_user()
    router.handle_message(tap("settime:morning:03:00"))
    assert user["reminder_times"] == {}
    assert "How to use me" in wa.sent[-1][2]


# ---------- family, limits, storage ----------

def test_family_join_and_language(world):
    db, wa, _ = world
    user = db.add_ready_user()
    user["family_join_code"] = "ABC234"
    router.handle_message(text("join abc234", sender=FAMILY))
    assert user["family_wa_id"] == FAMILY
    assert [(s[0], s[1]) for s in wa.sent] == [("text", FAMILY), ("list", FAMILY), ("text", CAREGIVER)]
    assert "connected to Priya" in wa.sent[0][2]

    router.handle_message(tap("famlang:hi", sender=FAMILY))
    assert user["family_language"] == "hi"
    assert FAMILY not in db.users


def test_family_copy_in_family_language(world):
    db, wa, fake_ai = world
    user = db.add_ready_user(family=FAMILY)
    user["family_language"] = "hi"
    fake_ai.transcript = "Doctor advice about medicines and food. " * 3
    fake_ai.summary = {**DOCTOR_SUMMARY, "summary_text_family": "पापा को मेटफॉर्मिन लेनी है।"}
    router.handle_message(voice())
    [family_msg] = [s for s in wa.sent if s[1] == FAMILY]
    assert "पापा को मेटफॉर्मिन लेनी है।" in family_msg[2]
    assert "Papa की डॉक्टर विज़िट का सारांश" in family_msg[2]


def test_daily_limit(world, monkeypatch):
    db, wa, _ = world
    monkeypatch.setenv("DAILY_AI_LIMIT", "2")
    config.get_settings.cache_clear()
    db.add_ready_user()
    for _ in range(2):
        router.handle_message(text("Can Papa eat rice?"))
    assert "a lot of messages today" not in wa.sent[-1][2]
    router.handle_message(text("Can Papa eat rice?"))
    assert "a lot of messages today" in wa.sent[-1][2]
    router.handle_message(text("medicines"))
    assert "a lot of messages today" not in wa.sent[-1][2]


def test_choosing_a_person_does_not_count_twice(world, monkeypatch):
    db, wa, _ = world
    monkeypatch.setenv("DAILY_AI_LIMIT", "1")
    config.get_settings.cache_clear()
    user = db.add_ready_user(patients=("Papa", "Mummy"))
    router.handle_message(text("Can she eat rice?"))
    router.handle_message(tap(f"for:{db.patient_id('Papa')}"))
    assert "a lot of messages today" not in wa.texts()
    assert sum(db.usage.values()) == 1 and user["pending"] is None


def test_reminder_job_cleans_up_old_duplicates(world):
    db, _, _ = world
    reminders.run_reminders(datetime(2026, 11, 26, 10, 0, tzinfo=IST))
    assert db.cleaned


def test_supabase_storage_backend(world, monkeypatch):
    db, wa, fake_ai = world
    monkeypatch.setenv("STORAGE_BACKEND", "supabase")
    monkeypatch.setenv("SUPABASE_URL", "https://proj.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "service-key")
    config.get_settings.cache_clear()
    files: dict[str, bytes] = {}
    calls: list[tuple] = []

    class Resp:
        def __init__(self, content=b""):
            self.content = content

        def raise_for_status(self):
            pass

    def post(url, headers=None, content=None, timeout=None):
        calls.append(("POST", url, headers))
        files[url] = content
        return Resp()

    def get(url, headers=None, timeout=None):
        calls.append(("GET", url, headers))
        return Resp(files[url])

    def request(method, url, headers=None, json=None, timeout=None):
        calls.append((method, url, json))
        return Resp()

    monkeypatch.setattr(storage.httpx, "post", post, raising=False)
    monkeypatch.setattr(storage.httpx, "get", get, raising=False)
    monkeypatch.setattr(storage.httpx, "request", request, raising=False)

    user = db.add_ready_user()
    fake_ai.transcript = "Doctor advice " * 10
    fake_ai.summary = DOCTOR_SUMMARY
    router.handle_message(voice())
    [visit_id] = db.visits
    key = f"{user['id']}/{visit_id}.ogg"
    assert db.recordings[visit_id] == {"audio": None, "mime_type": "audio/ogg; codecs=opus", "storage_key": key}
    assert calls[0][2]["Authorization"] == "Bearer service-key"

    router.handle_message(text("listen"))
    assert wa.sent[-1] == ("audio", CAREGIVER, (b"MEDIA:aud", "audio/ogg; codecs=opus"))

    router.handle_message(text("delete my data"))
    router.handle_message(tap("delete:yes"))
    assert calls[-1] == ("DELETE", "https://proj.supabase.co/storage/v1/object/recordings", {"prefixes": [key]})
