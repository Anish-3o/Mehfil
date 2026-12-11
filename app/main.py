"""FastAPI app. Vercel loads `app` from this file (see [tool.vercel] in pyproject.toml).

Local run:  uvicorn app.main:app --reload
"""

import html
import json
import logging
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, Header, Query, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import HTMLResponse, PlainTextResponse

from app.bot.parser import IncomingMessage, parse_webhook
from app.bot.router import handle_message
from app.core.config import get_settings
from app.core.security import verify_signature
from app.features.reminders import run_reminders
from app.i18n import t
from app.services import whatsapp

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("mehfil")

app = FastAPI(title="Mehfil")


WEB_DIR = Path(__file__).parent / "web"


@lru_cache
def _page(name: str) -> str:
    """The website pages, with the WhatsApp number and contact email filled in."""
    settings = get_settings()
    return (
        (WEB_DIR / name).read_text(encoding="utf-8")
        .replace("{{WHATSAPP_NUMBER}}", html.escape(settings.public_whatsapp_number))
        .replace("{{CONTACT_EMAIL}}", html.escape(settings.contact_email or "contact by WhatsApp"))
    )


@app.get("/", response_class=HTMLResponse)
def home() -> str:
    """The public website (Meta checks that the WhatsApp display name matches a real site)."""
    return _page("index.html")


@app.get("/privacy", response_class=HTMLResponse)
@app.get("/privacy.html", response_class=HTMLResponse)
def privacy() -> str:
    return _page("privacy.html")


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/webhook")
def verify_webhook(
    mode: str | None = Query(None, alias="hub.mode"),
    token: str | None = Query(None, alias="hub.verify_token"),
    challenge: str | None = Query(None, alias="hub.challenge"),
):
    """Meta calls this once when you save the webhook URL in the dashboard."""
    if mode == "subscribe" and token and token == get_settings().verify_token:
        return PlainTextResponse(challenge or "")
    return Response(status_code=403)


@app.post("/webhook")
async def receive_webhook(request: Request):
    raw = await request.body()
    settings = get_settings()

    if not settings.skip_signature_check and not verify_signature(
        raw, request.headers.get("X-Hub-Signature-256"), settings.app_secret
    ):
        log.warning("Rejected webhook with a bad or missing signature")
        return Response(status_code=401)

    try:
        payload = json.loads(raw or b"{}")
    except json.JSONDecodeError:
        return Response(status_code=400)

    for msg in parse_webhook(payload):
        # Our handlers use blocking HTTP and database calls, so run them in a thread.
        await run_in_threadpool(_safe_handle, msg)

    # Always answer 200 so Meta doesn't keep retrying messages we've already handled.
    return {"ok": True}


@app.get("/cron/reminders")
def cron_reminders(authorization: str | None = Header(None)):
    """Called every ~15 minutes by an outside scheduler (cron-job.org or GitHub Actions)."""
    secret = get_settings().cron_secret
    if not secret or authorization != f"Bearer {secret}":
        return Response(status_code=401)
    return run_reminders()


def _safe_handle(msg: IncomingMessage) -> None:
    try:
        handle_message(msg)
    except Exception:
        log.exception("Failed to handle message %s", msg.id)
        try:
            whatsapp.send_text(msg.wa_id, t("en", "error"))
        except Exception:
            log.exception("Could not send the error message either")
