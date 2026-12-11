"""All settings come from environment variables (Vercel -> Settings -> Environment Variables)."""

import os
from dataclasses import dataclass
from datetime import time
from functools import lru_cache

DEFAULT_REMINDER_TIMES = "morning=08:00,afternoon=14:00,evening=18:00,night=21:00"


@dataclass(frozen=True)
class Settings:
    # WhatsApp Cloud API
    whatsapp_token: str
    phone_number_id: str
    verify_token: str
    app_secret: str
    graph_api_version: str
    skip_signature_check: bool
    # Database
    database_url: str
    # Recording storage: "postgres" (simple) or "supabase" (Supabase Storage bucket)
    storage_backend: str
    supabase_url: str
    supabase_service_key: str
    supabase_bucket: str
    # AI provider (OpenAI-compatible)
    openai_api_key: str
    openai_base_url: str
    llm_model: str
    vision_model: str
    stt_model: str
    tts_model: str
    tts_voice: str
    embedding_model: str
    embedding_dim: int
    answer_max_distance: float
    daily_ai_limit: int
    # Reminders
    cron_secret: str
    reminder_times: dict[str, time]
    reminder_window_minutes: int
    missed_dose_minutes: int
    reminder_template: str
    missed_dose_template: str
    template_languages: tuple[str, ...]
    # Website
    public_whatsapp_number: str
    contact_email: str

    @property
    def graph_base_url(self) -> str:
        return f"https://graph.facebook.com/{self.graph_api_version}"


def parse_reminder_times(value: str) -> dict[str, time]:
    """'morning=08:00,night=21:00' -> {'morning': time(8, 0), 'night': time(21, 0)}"""
    times: dict[str, time] = {}
    for part in value.split(","):
        if "=" not in part:
            continue
        slot, clock = (p.strip() for p in part.split("=", 1))
        hour, minute = clock.split(":")
        times[slot] = time(int(hour), int(minute))
    return times


@lru_cache
def get_settings() -> Settings:
    env = os.environ.get
    llm_model = env("LLM_MODEL", "gpt-4o-mini")
    times = parse_reminder_times(DEFAULT_REMINDER_TIMES)
    times.update(parse_reminder_times(env("REMINDER_TIMES", "")))
    return Settings(
        whatsapp_token=env("WHATSAPP_TOKEN", ""),
        phone_number_id=env("PHONE_NUMBER_ID", ""),
        verify_token=env("VERIFY_TOKEN", ""),
        app_secret=env("APP_SECRET", ""),
        graph_api_version=env("GRAPH_API_VERSION", "v21.0"),
        skip_signature_check=env("SKIP_SIGNATURE_CHECK", "false").lower() == "true",
        database_url=env("DATABASE_URL", ""),
        storage_backend=env("STORAGE_BACKEND", "postgres").lower(),
        supabase_url=env("SUPABASE_URL", "").rstrip("/"),
        supabase_service_key=env("SUPABASE_SERVICE_KEY", ""),
        supabase_bucket=env("SUPABASE_BUCKET", "recordings"),
        openai_api_key=env("OPENAI_API_KEY", ""),
        openai_base_url=env("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/"),
        llm_model=llm_model,
        vision_model=env("VISION_MODEL", llm_model),
        stt_model=env("STT_MODEL", "whisper-1"),
        tts_model=env("TTS_MODEL", "tts-1"),
        tts_voice=env("TTS_VOICE", "alloy"),
        embedding_model=env("EMBEDDING_MODEL", "text-embedding-3-small"),
        embedding_dim=int(env("EMBEDDING_DIM", "1536")),
        answer_max_distance=float(env("ANSWER_MAX_DISTANCE", "0.6")),
        daily_ai_limit=int(env("DAILY_AI_LIMIT", "30")),
        cron_secret=env("CRON_SECRET", ""),
        reminder_times=times,
        reminder_window_minutes=int(env("REMINDER_WINDOW_MINUTES", "60")),
        missed_dose_minutes=int(env("MISSED_DOSE_MINUTES", "90")),
        reminder_template=env("REMINDER_TEMPLATE", "medicine_reminder"),
        missed_dose_template=env("MISSED_DOSE_TEMPLATE", "missed_dose_alert"),
        template_languages=tuple(
            code.strip() for code in env("TEMPLATE_LANGUAGES", "en,hi").split(",") if code.strip()
        ),
        public_whatsapp_number="".join(ch for ch in env("PUBLIC_WHATSAPP_NUMBER", "") if ch.isdigit()),
        contact_email=env("CONTACT_EMAIL", ""),
    )
