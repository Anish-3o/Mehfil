"""Tests for the pure logic (no network, database or API keys needed)."""

import hashlib
import hmac
import string
from datetime import date, datetime, time

from app.bot.onboarding import clean_spoken_name, handle, new_join_code, welcome_reply
from app.bot.parser import parse_webhook
from app.core.clock import IST
from app.core.config import parse_reminder_times
from app.core.security import verify_signature
from app.domain.chunking import chunk_text
from app.domain.formatting import format_schedule, format_time, medicines_short_text, render_visit_card
from app.domain.medicines import (
    TIME_CHOICES,
    due_slot,
    end_date,
    merge_times,
    normalize_medicines,
    parse_clock,
    remindable,
)
from app.i18n import LANGUAGE_MENU, STRINGS, t
from app.prompts import fill

TIMES = parse_reminder_times("morning=08:00,afternoon=14:00,evening=18:00,night=21:00")


# ---------- security ----------

def test_signature_valid_and_invalid():
    body = b'{"hello": "world"}'
    sig = "sha256=" + hmac.new(b"secret", body, hashlib.sha256).hexdigest()
    assert verify_signature(body, sig, "secret")
    assert not verify_signature(body, sig, "wrong-secret")
    assert not verify_signature(body + b" ", sig, "secret")
    assert not verify_signature(body, None, "secret")
    assert not verify_signature(body, sig, "")


# ---------- parser ----------

def _payload(message: dict) -> dict:
    return {"entry": [{"changes": [{"value": {
        "contacts": [{"wa_id": "919800000000", "profile": {"name": "Ramesh"}}],
        "messages": [message],
    }}]}]}


def test_parse_text_message():
    [msg] = parse_webhook(_payload(
        {"id": "wamid.1", "from": "919800000000", "type": "text", "text": {"body": "Hi"}}))
    assert (msg.id, msg.wa_id, msg.type, msg.text, msg.profile_name) == (
        "wamid.1", "919800000000", "text", "Hi", "Ramesh")


def test_parse_voice_note():
    [msg] = parse_webhook(_payload({
        "id": "wamid.2", "from": "919800000000", "type": "audio",
        "audio": {"id": "media-123", "mime_type": "audio/ogg; codecs=opus", "voice": True}}))
    assert msg.type == "audio" and msg.media_id == "media-123"


def test_audio_file_from_recorder_app_counts_as_audio():
    [msg] = parse_webhook(_payload({
        "id": "wamid.3", "from": "919800000000", "type": "document",
        "document": {"id": "doc-1", "mime_type": "audio/mp4", "filename": "visit.m4a"}}))
    assert msg.type == "audio" and msg.media_id == "doc-1"


def test_parse_prescription_photo():
    [msg] = parse_webhook(_payload({
        "id": "wamid.4", "from": "919800000000", "type": "image",
        "image": {"id": "img-1", "mime_type": "image/jpeg"}}))
    assert msg.type == "image" and msg.media_id == "img-1"


def test_parse_button_reply_keeps_id():
    [msg] = parse_webhook(_payload({
        "id": "wamid.5", "from": "919800000000", "type": "interactive",
        "interactive": {"type": "button_reply", "button_reply": {"id": "replay:12", "title": "🔊 Listen again"}}}))
    assert msg.type == "text" and msg.button_id == "replay:12"


def test_parse_template_quick_reply_payload():
    [msg] = parse_webhook(_payload({
        "id": "wamid.6", "from": "919800000000", "type": "button",
        "button": {"payload": "taken:40", "text": "✅ Taken"}}))
    assert msg.button_id == "taken:40" and msg.text == "✅ Taken"


def test_status_updates_are_ignored():
    payload = {"entry": [{"changes": [{"value": {"statuses": [{"id": "x", "status": "read"}]}}]}]}
    assert parse_webhook(payload) == []


# ---------- onboarding ----------

def test_full_onboarding_flow_by_tapping():
    user = {"step": "language", "language": "en"}

    r = handle(user, "lang:hi")
    assert r.updates == {"language": "hi", "step": "consent"}
    assert r.replies[0].buttons == [("yes", "हाँ"), ("no", "नहीं")]
    user.update(r.updates)

    r = handle(user, "yes")
    assert r.updates == {"consent": True, "step": "name"}
    user.update(r.updates)

    r = handle(user, "Priya")  # the caregiver's own name
    assert r.updates == {"name": "Priya", "step": "patient"}
    user.update(r.updates)

    r = handle(user, "Papa")  # the person she looks after
    assert r.new_patient == "Papa" and r.updates == {"step": "more_patients"}
    assert [b[0] for b in r.replies[0].buttons] == ["add", "done"]
    user.update(r.updates)

    r = handle(user, "add")
    assert r.updates == {"step": "patient"}
    user.update(r.updates)
    r = handle(user, "Mummy", patient_count=1)
    assert r.new_patient == "Mummy"
    user.update(r.updates)

    r = handle(user, "done")
    assert r.updates == {"step": "family"} and "Priya" in r.replies[0].text
    user.update(r.updates)

    r = handle(user, "yes")
    code = r.updates["family_join_code"]
    assert r.updates["step"] == "done"
    assert f"JOIN {code}" in r.replies[0].text


def test_patient_names_are_not_mistaken_for_buttons():
    r = handle({"step": "patient", "language": "en"}, "Nooru")
    assert r.new_patient == "Nooru"
    r = handle({"step": "patient", "language": "en"}, "yes")
    assert r.new_patient is None


def test_add_patient_later_returns_to_done():
    r = handle({"step": "add_patient", "language": "en"}, "Dadi", patient_count=2)
    assert r.new_patient == "Dadi" and r.updates == {"step": "done"}


def test_at_most_ten_people():
    r = handle({"step": "add_patient", "language": "en"}, "Someone", patient_count=10)
    assert r.new_patient is None and "up to 10" in r.replies[0].text


def test_typing_still_works():
    r = handle({"step": "language"}, "1")
    assert r.updates["language"] == LANGUAGE_MENU["1"]
    r = handle({"step": "language"}, "tamil")
    assert r.updates["language"] == "ta"
    r = handle({"step": "consent", "language": "hi"}, "haan")
    assert r.updates["consent"] is True


def test_bad_language_choice_shows_menu_again():
    r = handle({"step": "language"}, "hello")
    assert r.updates == {} and r.replies[0].list_rows


def test_welcome_has_a_row_per_language():
    reply = welcome_reply()
    assert len(reply.list_rows) == 6
    assert all(row_id.startswith("lang:") for row_id, _, _ in reply.list_rows)


def test_consent_no_saves_nothing():
    assert handle({"step": "consent", "language": "en"}, "no").updates == {}


def test_changing_language_skips_setup_for_existing_user():
    r = handle({"step": "language", "language": "hi", "consent": True, "name": "Ramesh"}, "lang:en")
    assert r.updates == {"language": "en", "step": "done"}


def test_clean_spoken_name():
    assert clean_spoken_name("My name is Ramesh.") == "Ramesh"
    assert clean_spoken_name("मेरा नाम सीता है।") == "सीता"
    assert clean_spoken_name("Mera naam Suresh Kumar hai") == "Suresh Kumar"


def test_join_codes_are_readable():
    code = new_join_code()
    assert len(code) == 6 and not set(code) & set("01IO")


# ---------- languages ----------

def test_translation_falls_back_to_english():
    assert t("ta", "help") == STRINGS["en"]["help"]
    assert t("hi", "help") == STRINGS["hi"]["help"]


def test_hindi_strings_match_english_keys_and_placeholders():
    fmt = string.Formatter()
    for key, text in STRINGS["hi"].items():
        assert key in STRINGS["en"], key
        en_fields = {f for _, f, _, _ in fmt.parse(STRINGS["en"][key]) if f}
        hi_fields = {f for _, f, _, _ in fmt.parse(text) if f}
        assert en_fields == hi_fields, key


def test_button_labels_fit_whatsapp_limit():
    for lang in STRINGS:
        for key, text in STRINGS[lang].items():
            if key.startswith("btn_"):
                assert len(text) <= 20, (lang, key, text)


# ---------- medicines ----------

def test_normalize_medicines_cleans_ai_output():
    meds = normalize_medicines([
        {"name": "Metformin", "dose": "500 mg", "slots": ["night", "Morning", "lunch"],
         "food": "After", "duration_days": "30 days"},
        {"name": "Paracetamol", "slots": [], "notes": "only when needed", "duration_days": True},
        {"name": ""},
        "not a dict",
    ])
    assert meds[0] == {"name": "Metformin", "dose": "500 mg", "slots": ["morning", "night"],
                       "food": "after", "duration_days": 30, "notes": ""}
    assert meds[1]["slots"] == [] and meds[1]["duration_days"] is None
    assert len(meds) == 2
    assert [m["name"] for m in remindable(meds)] == ["Metformin"]


def test_end_date():
    assert end_date(date(2026, 11, 26), 5) == date(2026, 11, 30)
    assert end_date(date(2026, 11, 26), None) is None


def test_due_slot_window():
    def at(h, m):
        return datetime(2026, 11, 26, h, m, tzinfo=IST)
    assert due_slot(at(8, 0), TIMES, 60) == "morning"
    assert due_slot(at(8, 59), TIMES, 60) == "morning"
    assert due_slot(at(9, 0), TIMES, 60) is None
    assert due_slot(at(7, 59), TIMES, 60) is None
    assert due_slot(at(21, 30), TIMES, 60) == "night"


def test_user_reminder_times_override_defaults():
    times = merge_times(TIMES, {"morning": "07:30", "night": "bad", "lunch": "13:00"})
    assert times["morning"] == time(7, 30)
    assert times["night"] == time(21, 0)  # invalid value ignored
    assert "lunch" not in times


def test_time_choices_fit_a_whatsapp_list():
    for slot, choices in TIME_CHOICES.items():
        assert 1 <= len(choices) <= 10, slot
        assert all(parse_clock(c) for c in choices)
    assert parse_clock("25:00") is None and parse_clock("7:30") == time(7, 30)


def test_reminder_times_override():
    times = parse_reminder_times("morning=07:30, night=22:15")
    assert times == {"morning": time(7, 30), "night": time(22, 15)}


# ---------- formatting ----------

def test_format_time():
    assert format_time(time(8, 0)) == "8:00 AM"
    assert format_time(time(21, 0)) == "9:00 PM"
    assert format_time(time(12, 30)) == "12:30 PM"


def test_schedule_groups_by_time_of_day():
    meds = normalize_medicines([
        {"name": "Metformin", "dose": "500 mg", "slots": ["morning", "night"], "food": "after", "duration_days": 30},
        {"name": "Paracetamol", "slots": [], "notes": "only when needed"},
    ])
    text = format_schedule(meds, "en", TIMES)
    assert "☀️ Morning (8:00 AM)\n• Metformin (500 mg) – after food, 30 days" in text
    assert "🌙 Night (9:00 PM)" in text
    assert "When needed" in text and "Paracetamol – only when needed" in text
    assert "Afternoon" not in text


def test_visit_card_shows_sections_and_footer():
    summary = {"food_advice": ["Less salt"], "tests": ["Sugar test"], "next_visit": "10 December",
               "other_instructions": [], "unclear": ["One medicine name"], "summary_text": "x"}
    meds = normalize_medicines([{"name": "Amlodipine", "slots": ["morning"]}])
    card = render_visit_card(summary, meds, "en", TIMES)
    for part in ("💊 Medicines", "Amlodipine", "🍽️ Food", "Less salt", "🧪 Tests",
                 "📅 Next visit: 10 December", "❓ Not clear", "ℹ️"):
        assert part in card


def test_visit_card_falls_back_to_plain_summary():
    card = render_visit_card({"summary_text": "Rest for two days."}, [], "en", TIMES)
    assert "Rest for two days." in card


def test_medicines_short_text_for_templates():
    rows = [{"name": "Metformin", "dose": "500 mg", "food": "after"}, {"name": "Amlodipine", "dose": "", "food": None}]
    assert medicines_short_text(rows, "en") == "Metformin 500 mg (after food), Amlodipine"


def test_fill_leaves_json_braces_alone():
    assert fill('{"kind": ""} in {language}', language="Hindi") == '{"kind": ""} in Hindi'


# ---------- chunking ----------

def test_chunking_short_text_is_one_chunk():
    assert chunk_text("Take one tablet after breakfast. No salt.") == [
        "Take one tablet after breakfast. No salt."]


def test_chunking_long_text_splits_with_overlap():
    text = " ".join(f"Sentence number {i} about medicine." for i in range(60))
    chunks = chunk_text(text, max_chars=200)
    assert len(chunks) > 1 and all(len(c) <= 240 for c in chunks)
    assert chunks[1].startswith(chunks[0].split(". ")[-1].rstrip("."))


def test_chunking_handles_hindi_danda():
    assert len(chunk_text("सुबह एक गोली लें। नमक कम खाएँ।", max_chars=20)) == 2


def test_find_named_patient_in_question():
    pytest = __import__("pytest")
    pytest.importorskip("httpx")
    from app.features.people import find_named_patient
    patients = [{"id": 1, "name": "Papa"}, {"id": 2, "name": "Mummy"}]
    assert find_named_patient(patients, "Can papa eat bananas?")["id"] == 1
    assert find_named_patient(patients, "Can Papa and Mummy walk?") is None
    assert find_named_patient(patients, "Can she eat rice?") is None
    assert find_named_patient([{"id": 3, "name": "Ma"}], "Can I eat mango?") is None  # whole words only
