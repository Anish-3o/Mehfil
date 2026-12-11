"""In-memory stand-ins for the database, WhatsApp and the AI, used by the tests.

FakeDB has the same functions (names and arguments) as app/db.
"""

import itertools
from datetime import datetime, timedelta

from app.domain.medicines import end_date


class FakeDB:
    def __init__(self):
        self.seen, self.users, self.patients, self.visits, self.recordings = set(), {}, {}, {}, {}
        self.chunks, self.prescriptions, self.medicines, self.logs = [], {}, [], {}
        self.usage: dict = {}
        self.cleaned = False
        self._ids = itertools.count(1)

    def _id(self):
        return next(self._ids)

    # ---------- helpers for tests ----------
    def add_ready_user(self, wa_id="919800000000", language="en", family=None, patients=("Papa",)):
        user, _ = self.get_or_create_user(wa_id)
        user.update(step="done", consent=True, name="Priya", language=language, family_wa_id=family)
        for name in patients:
            self.add_patient(user["id"], name)
        return user

    def patient_id(self, name):
        return next(pid for pid, p in self.patients.items() if p["name"] == name)

    def _user(self, user_id):
        return next(u for u in self.users.values() if u["id"] == user_id)

    # ---------- users ----------
    def mark_processed(self, message_id):
        if message_id in self.seen:
            return False
        self.seen.add(message_id)
        return True

    def cleanup_processed(self, older_than_days=2):
        self.cleaned = True

    def bump_usage(self, user_id, day):
        self.usage[(user_id, day)] = self.usage.get((user_id, day), 0) + 1
        return self.usage[(user_id, day)]

    def get_or_create_user(self, wa_id):
        if wa_id in self.users:
            return self.users[wa_id], False
        self.users[wa_id] = {"id": self._id(), "wa_id": wa_id, "language": "en", "step": "language",
                             "consent": False, "name": None, "family_wa_id": None, "family_join_code": None,
                             "family_language": "en", "reminder_times": {}, "pending": None}
        return self.users[wa_id], True

    def update_user(self, user_id, **fields):
        self._user(user_id).update(fields)

    def find_user_by_join_code(self, code):
        return next((u for u in self.users.values() if u["family_join_code"] == code), None)

    def link_family(self, user_id, family_wa_id):
        self._user(user_id).update(family_wa_id=family_wa_id, family_join_code=None)

    def set_family_language(self, family_wa_id, language):
        linked = [u for u in self.users.values() if u["family_wa_id"] == family_wa_id]
        for u in linked:
            u["family_language"] = language
        return len(linked)

    def delete_user_data(self, wa_id):
        user = self.users.pop(wa_id, None)
        if user:
            self.patients = {k: p for k, p in self.patients.items() if p["user_id"] != user["id"]}

    # ---------- patients ----------
    def add_patient(self, user_id, name):
        pid = self._id()
        self.patients[pid] = {"id": pid, "user_id": user_id, "name": name}
        return pid

    def list_patients(self, user_id):
        return [{"id": p["id"], "name": p["name"]} for p in self.patients.values() if p["user_id"] == user_id]

    def get_patient(self, user_id, patient_id):
        p = self.patients.get(patient_id)
        return {"id": p["id"], "name": p["name"]} if p and p["user_id"] == user_id else None

    # ---------- visits ----------
    def save_visit(self, user_id, patient_id, transcript, summary, summary_text):
        vid = self._id()
        self.visits[vid] = {"id": vid, "user_id": user_id, "patient_id": patient_id, "transcript": transcript,
                            "summary": summary, "summary_text": summary_text,
                            "patient_name": self.patients[patient_id]["name"],
                            "created_at": datetime(2026, 11, 20, 11, 0)}
        return vid

    def save_recording(self, visit_id, audio, mime_type, storage_key):
        self.recordings[visit_id] = {"audio": audio, "mime_type": mime_type, "storage_key": storage_key}

    def recording_keys(self, user_id):
        return [r["storage_key"] for vid, r in self.recordings.items()
                if r["storage_key"] and self.visits[vid]["user_id"] == user_id]

    def get_recording(self, user_id, visit_id=None):
        visits = [v for v in self.visits.values() if v["user_id"] == user_id and v["id"] in self.recordings]
        if visit_id is not None:
            visits = [v for v in visits if v["id"] == visit_id]
        if not visits:
            return None
        v = visits[-1]
        return {**self.recordings[v["id"]], "visit_id": v["id"], "created_at": v["created_at"],
                "patient_name": v["patient_name"]}

    def list_visits(self, user_id, limit=10):
        return [v for v in self.visits.values() if v["user_id"] == user_id][::-1][:limit]

    def get_visit(self, user_id, visit_id):
        v = self.visits.get(visit_id)
        return v if v and v["user_id"] == user_id else None

    def save_chunks(self, visit_id, user_id, patient_id, chunks, embeddings):
        assert len(chunks) == len(embeddings)
        self.chunks += [{"patient_id": patient_id, "content": c, "created_at": datetime(2026, 11, 20)}
                        for c in chunks]

    def search_chunks(self, patient_id, embedding, limit=4):
        return [{**c, "distance": 0.2} for c in self.chunks if c["patient_id"] == patient_id][:limit]

    # ---------- prescriptions / medicines ----------
    def save_prescription(self, user_id, patient_id, data):
        rx = self._id()
        self.prescriptions[rx] = {"patient_id": patient_id, "data": data}
        return rx

    def save_medicines(self, user_id, patient_id, source, source_id, medicines):
        for m in medicines:
            self.medicines.append({**m, "user_id": user_id, "patient_id": patient_id, "source": source,
                                   "source_id": source_id, "active": False, "start_date": None,
                                   "end_date": None})

    def activate_medicines(self, user_id, source, source_id, start):
        patients = set()
        for m in self.medicines:
            if (m["user_id"], m["source"], m["source_id"]) == (user_id, source, source_id) \
                    and not m["active"] and m["slots"]:
                m.update(active=True, start_date=start, end_date=end_date(start, m["duration_days"]))
                patients.add(m["patient_id"])
        return sorted(patients)

    def discard_medicines(self, user_id, source, source_id):
        self.medicines = [m for m in self.medicines if m["active"] or
                          (m["user_id"], m["source"], m["source_id"]) != (user_id, source, source_id)]

    def active_medicines(self, user_id, today, patient_id=None):
        meds = [m for m in self.medicines if m["user_id"] == user_id and m["active"]
                and m["start_date"] <= today and (m["end_date"] is None or m["end_date"] >= today)
                and (patient_id is None or m["patient_id"] == patient_id)]
        return [{**m, "patient_name": self.patients[m["patient_id"]]["name"]}
                for m in sorted(meds, key=lambda m: m["patient_id"])]

    def stop_reminders(self, user_id):
        for m in self.medicines:
            if m["user_id"] == user_id:
                m["active"] = False

    # ---------- reminders ----------
    def active_reminder_rows(self, today):
        rows = []
        for m in self.medicines:
            if m["active"] and m["start_date"] <= today and (m["end_date"] is None or m["end_date"] >= today):
                u = self._user(m["user_id"])
                rows.append({"user_id": u["id"], "wa_id": u["wa_id"], "user_name": u["name"],
                             "language": u["language"], "reminder_times": u["reminder_times"],
                             "patient_id": m["patient_id"], "patient_name": self.patients[m["patient_id"]]["name"],
                             "name": m["name"], "dose": m["dose"], "food": m["food"], "slots": m["slots"]})
        return sorted(rows, key=lambda r: r["patient_id"])

    def claim_reminder(self, user_id, patient_id, day, slot, medicines_text):
        if any((l["patient_id"], l["log_date"], l["slot"]) == (patient_id, day, slot) for l in self.logs.values()):
            return None
        lid = self._id()
        self.logs[lid] = {"id": lid, "user_id": user_id, "patient_id": patient_id, "log_date": day,
                          "slot": slot, "medicines_text": medicines_text, "sent_at": None, "taken_at": None,
                          "family_notified_at": None}
        return lid

    def mark_reminder_sent(self, log_id):
        self.logs[log_id]["sent_at"] = datetime.now()

    def release_reminder(self, log_id):
        if self.logs.get(log_id, {}).get("sent_at") is None:
            self.logs.pop(log_id, None)

    def mark_taken(self, user_id, log_id=None):
        candidates = [l for l in self.logs.values() if l["user_id"] == user_id and l["sent_at"]]
        if log_id is not None:
            candidates = [l for l in candidates if l["id"] == log_id]
        else:
            candidates = [l for l in candidates if l["taken_at"] is None][-1:]
        for l in candidates:
            l["taken_at"] = l["taken_at"] or datetime.now()
        return self.patients[candidates[0]["patient_id"]]["name"] if candidates else None

    def missed_doses(self, after_minutes):
        out = []
        for l in self.logs.values():
            u = self._user(l["user_id"])
            if l["sent_at"] and not l["taken_at"] and not l["family_notified_at"] and u["family_wa_id"] \
                    and l["sent_at"] < datetime.now() - timedelta(minutes=after_minutes):
                out.append({"id": l["id"], "slot": l["slot"], "medicines_text": l["medicines_text"],
                            "patient_name": self.patients[l["patient_id"]]["name"],
                            "family_wa_id": u["family_wa_id"], "family_language": u["family_language"]})
        return out

    def mark_family_notified(self, log_id):
        self.logs[log_id]["family_notified_at"] = datetime.now()


class FakeWhatsApp:
    def __init__(self):
        self.sent: list[tuple] = []  # (kind, to, content)

    def send_text(self, to, body):
        self.sent.append(("text", to, body))

    def send_buttons(self, to, body, buttons):
        self.sent.append(("buttons", to, (body, buttons)))

    def send_list(self, to, body, label, rows):
        self.sent.append(("list", to, (body, rows)))

    def send_template(self, to, name, language, params, quick_reply_payloads=None):
        self.sent.append(("template", to, (name, language, params, quick_reply_payloads)))

    def send_audio(self, to, data, mime_type):
        self.sent.append(("audio", to, (data, mime_type)))

    def download_media(self, media_id):
        return b"MEDIA:" + media_id.encode(), "audio/ogg"

    def kinds(self):
        return [s[0] for s in self.sent]

    def texts(self):
        return "\n".join(s[2] for s in self.sent if s[0] == "text")

    def buttons(self):
        return [b for s in self.sent if s[0] == "buttons" for b in s[2][1]]

    def last_buttons(self):
        return next(s[2][1] for s in reversed(self.sent) if s[0] == "buttons")


class FakeAI:
    TTS_FORMATS = {"opus": "audio/ogg", "mp3": "audio/mpeg"}

    def __init__(self):
        self.transcript = ""
        self.kind = "doctor_advice"
        self.summary: dict = {}
        self.prescription: dict = {}
        self.answer = "NO_ANSWER"
        self.calls: list[tuple] = []

    def transcribe(self, audio, mime_type):
        return self.transcript

    def classify_voice_note(self, transcript):
        return self.kind

    def chat_json(self, system, user):
        self.calls.append(("chat_json", system, user))
        return self.summary

    def chat_text(self, system, user):
        self.calls.append(("chat_text", system, user))
        return self.answer

    def read_prescription(self, image, mime_type, language, patient):
        self.calls.append(("read_prescription", language, patient))
        return self.prescription

    def speak(self, text, fmt="opus"):
        return b"VOICE"

    def embed(self, texts):
        return [[0.1, 0.2] for _ in texts]
