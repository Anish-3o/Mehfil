"""AI calls: speech-to-text, summaries, prescription reading, text-to-speech, embeddings.

Uses an OpenAI-compatible HTTP API. To use another provider (for example
Sarvam AI or Bhashini for better Indian-language speech), replace the body
of the matching function and keep its inputs and outputs the same.
"""

import base64
import json

import httpx

from app.core.config import get_settings
from app.prompts import CLASSIFY_SYSTEM, PRESCRIPTION_SYSTEM, fill

_EXTENSIONS = {
    "audio/ogg": "ogg",
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "audio/aac": "aac",
    "audio/amr": "amr",
    "audio/wav": "wav",
}

# Text-to-speech format -> mime type WhatsApp should receive
TTS_FORMATS = {"opus": "audio/ogg", "mp3": "audio/mpeg"}


def _headers() -> dict:
    return {"Authorization": f"Bearer {get_settings().openai_api_key}"}


def transcribe(audio: bytes, mime_type: str) -> str:
    s = get_settings()
    base_mime = mime_type.split(";")[0].strip()
    ext = _EXTENSIONS.get(base_mime, "ogg")
    response = httpx.post(
        f"{s.openai_base_url}/audio/transcriptions",
        headers=_headers(),
        data={"model": s.stt_model},
        files={"file": (f"visit.{ext}", audio, base_mime)},
        timeout=180,
    )
    response.raise_for_status()
    return response.json().get("text", "")


def _chat(messages: list[dict], json_mode: bool, model: str | None = None) -> str:
    s = get_settings()
    body = {"model": model or s.llm_model, "temperature": 0.1, "messages": messages}
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    response = httpx.post(
        f"{s.openai_base_url}/chat/completions", headers=_headers(), json=body, timeout=120
    )
    response.raise_for_status()
    return response.json()["choices"][0]["message"]["content"]


def chat_json(system: str, user: str) -> dict:
    return json.loads(_chat([{"role": "system", "content": system}, {"role": "user", "content": user}], True))


def chat_text(system: str, user: str) -> str:
    return _chat([{"role": "system", "content": system}, {"role": "user", "content": user}], False).strip()


def classify_voice_note(transcript: str) -> str:
    """'doctor_advice' or 'question'."""
    try:
        kind = chat_json(CLASSIFY_SYSTEM, transcript[:3000]).get("kind")
    except Exception:
        kind = None
    if kind in ("doctor_advice", "question"):
        return kind
    return "doctor_advice" if len(transcript) > 300 else "question"


def read_prescription(image: bytes, mime_type: str, language: str, patient: str) -> dict:
    s = get_settings()
    data_url = f"data:{mime_type.split(';')[0]};base64,{base64.b64encode(image).decode()}"
    content = _chat(
        [
            {"role": "system", "content": fill(PRESCRIPTION_SYSTEM, language=language, patient=patient)},
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": f"Read this prescription. Patient language: {language}."},
                    {"type": "image_url", "image_url": {"url": data_url}},
                ],
            },
        ],
        json_mode=True,
        model=s.vision_model,
    )
    return json.loads(content)


def speak(text: str, fmt: str = "opus") -> bytes:
    """Audio of the text. 'opus' gives OGG/Opus (a WhatsApp voice note), 'mp3' an audio file."""
    s = get_settings()
    response = httpx.post(
        f"{s.openai_base_url}/audio/speech",
        headers=_headers(),
        json={"model": s.tts_model, "voice": s.tts_voice, "input": text[:4000], "response_format": fmt},
        timeout=90,
    )
    response.raise_for_status()
    return response.content


def embed(texts: list[str]) -> list[list[float]]:
    s = get_settings()
    response = httpx.post(
        f"{s.openai_base_url}/embeddings",
        headers=_headers(),
        json={"model": s.embedding_model, "input": texts},
        timeout=60,
    )
    response.raise_for_status()
    data = sorted(response.json()["data"], key=lambda item: item["index"])
    return [item["embedding"] for item in data]
