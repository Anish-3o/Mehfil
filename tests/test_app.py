"""HTTP endpoint tests. Needs the project dependencies: pip install -e ".[dev]"."""

import hashlib
import hmac
import json

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")

from fastapi.testclient import TestClient  # noqa: E402

from app.core import config  # noqa: E402


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("VERIFY_TOKEN", "my-verify-token")
    monkeypatch.setenv("APP_SECRET", "my-app-secret")
    monkeypatch.setenv("CRON_SECRET", "my-cron-secret")
    monkeypatch.setenv("SKIP_SIGNATURE_CHECK", "false")
    monkeypatch.setenv("PUBLIC_WHATSAPP_NUMBER", "+91 98000 00000")
    monkeypatch.setenv("CONTACT_EMAIL", "hello@example.org")
    config.get_settings.cache_clear()
    from app.main import app
    yield TestClient(app)
    config.get_settings.cache_clear()


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_website_pages(client, monkeypatch):
    from app import main
    main._page.cache_clear()
    home = client.get("/")
    assert home.status_code == 200 and "Mehfil" in home.text
    assert "https://wa.me/919800000000?text=Hi" in home.text and "{{" not in home.text
    privacy = client.get("/privacy")
    assert privacy.status_code == 200 and "hello@example.org" in privacy.text
    assert client.get("/privacy.html").status_code == 200
    main._page.cache_clear()


def test_webhook_verification(client):
    ok = client.get("/webhook", params={
        "hub.mode": "subscribe", "hub.verify_token": "my-verify-token", "hub.challenge": "12345"})
    assert ok.status_code == 200 and ok.text == "12345"
    bad = client.get("/webhook", params={
        "hub.mode": "subscribe", "hub.verify_token": "wrong", "hub.challenge": "12345"})
    assert bad.status_code == 403


def test_webhook_rejects_unsigned_requests(client):
    assert client.post("/webhook", content=b"{}").status_code == 401


def test_webhook_accepts_signed_status_update(client):
    body = json.dumps({"entry": [{"changes": [{"value": {"statuses": []}}]}]}).encode()
    sig = "sha256=" + hmac.new(b"my-app-secret", body, hashlib.sha256).hexdigest()
    assert client.post("/webhook", content=body, headers={"X-Hub-Signature-256": sig}).status_code == 200


def test_cron_needs_the_secret(client, monkeypatch):
    assert client.get("/cron/reminders").status_code == 401
    assert client.get("/cron/reminders", headers={"Authorization": "Bearer wrong"}).status_code == 401

    import app.main as main
    monkeypatch.setattr(main, "run_reminders", lambda: {"sent": 0, "failed": 0, "family_alerts": 0})
    ok = client.get("/cron/reminders", headers={"Authorization": "Bearer my-cron-secret"})
    assert ok.status_code == 200 and ok.json()["sent"] == 0
