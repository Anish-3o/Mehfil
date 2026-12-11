"""Ask later: answer a caregiver's question only from ONE patient's visits and medicines (RAG)."""

from app import db
from app.bot.send import send_voice
from app.core.clock import today_ist
from app.core.config import get_settings
from app.domain.formatting import format_schedule
from app.features.reminder_times import user_times
from app.i18n import language_name, t
from app.prompts import ANSWER_SYSTEM, ANSWER_USER, fill
from app.services import ai, whatsapp

NO_ANSWER = "NO_ANSWER"


def answer_question(user: dict, patient: dict, question: str, voice: bool = False) -> None:
    """voice=True when the question came as a voice note: the answer is also read aloud."""
    to = user["wa_id"]
    lang = user.get("language") or "en"
    name = patient["name"]

    def reply(text: str, spoken: str | None = None) -> None:
        whatsapp.send_text(to, text)
        if voice:
            send_voice(to, spoken or text)

    # 1. Closest pieces of this patient's doctor visits + their current medicine schedule
    [query_embedding] = ai.embed([question])
    matches = db.search_chunks(patient["id"], query_embedding)
    relevant = [m for m in matches if m["distance"] <= get_settings().answer_max_distance]
    medicines = db.active_medicines(user["id"], today_ist(), patient["id"])

    if not relevant and not medicines:
        reply(t(lang, "no_answer", name=name))
        return

    context = [f"[Visit on {m['created_at']:%d %b %Y}] {m['content']}" for m in relevant]
    if medicines:
        context.append("Current medicine schedule:\n" + format_schedule(medicines, "en", user_times(user)))

    # 2. Let the AI answer using only that context
    answer = ai.chat_text(
        fill(ANSWER_SYSTEM, patient=name, language=language_name(lang)),
        fill(ANSWER_USER, patient=name, context="\n\n".join(context), question=question),
    )
    if not answer or NO_ANSWER in answer:
        reply(t(lang, "no_answer", name=name))
    else:
        reply(f"{answer}{t(lang, 'footer')}", spoken=answer)
