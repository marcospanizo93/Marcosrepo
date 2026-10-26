import hashlib
import hmac
import json

from fastapi.testclient import TestClient

from bot.config import Settings
from bot.instagram import split_message, valid_signature
from bot.main import Bot, create_app, extract_messages

SECRET = "app-secret"


class FakeGenerator:
    def __init__(self):
        self.calls = []

    async def reply(self, history):
        self.calls.append(history)
        return "¡Hola! Abrimos de 9 a 18h."


class FakeInstagram:
    def __init__(self):
        self.sent = []

    async def send_text(self, recipient_id, text):
        self.sent.append((recipient_id, text))


def make_client():
    settings = Settings("token", SECRET, "verify-me", "claude-opus-5-5", "info", "v23.0")
    bot = Bot(settings, generator=FakeGenerator(), instagram=FakeInstagram())
    return TestClient(create_app(bot)), bot


def dm(text="Hola, ¿a qué hora abren?", mid="m1", sender="111", account="999", **extra):
    return {
        "object": "instagram",
        "entry": [{"id": account, "messaging": [
            {"sender": {"id": sender}, "recipient": {"id": account},
             "message": {"mid": mid, "text": text, **extra}}
        ]}],
    }


def post(client, payload, secret=SECRET):
    body = json.dumps(payload).encode()
    sig = "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return client.post("/webhook", content=body, headers={"X-Hub-Signature-256": sig})


def test_webhook_verification():
    client, _ = make_client()
    ok = client.get("/webhook", params={"hub.mode": "subscribe", "hub.verify_token": "verify-me", "hub.challenge": "42"})
    assert ok.status_code == 200 and ok.text == "42"
    bad = client.get("/webhook", params={"hub.mode": "subscribe", "hub.verify_token": "x", "hub.challenge": "42"})
    assert bad.status_code == 403


def test_replies_to_dm():
    client, bot = make_client()
    assert post(client, dm()).status_code == 200
    assert bot.instagram.sent == [("111", "¡Hola! Abrimos de 9 a 18h.")]
    assert bot.generator.calls[0] == [{"role": "user", "content": "Hola, ¿a qué hora abren?"}]


def test_rejects_bad_signature():
    client, bot = make_client()
    assert post(client, dm(), secret="wrong").status_code == 403
    assert bot.instagram.sent == []


def test_ignores_echo_and_duplicates():
    client, bot = make_client()
    post(client, dm(is_echo=True))
    post(client, dm(mid="m2"))
    post(client, dm(mid="m2"))  # reintento de Meta
    assert len(bot.instagram.sent) == 1


def test_keeps_conversation_history():
    client, bot = make_client()
    post(client, dm(text="Hola", mid="a"))
    post(client, dm(text="¿Y los sábados?", mid="b"))
    assert [m["role"] for m in bot.generator.calls[1]] == ["user", "assistant", "user"]


def test_attachment_without_text():
    msgs = extract_messages(dm(text=None, attachments=[{"type": "image"}]))
    assert len(msgs) == 1 and "foto" in msgs[0][2]


def test_split_message_and_signature():
    parts = split_message("palabra " * 300)
    assert all(len(p) <= 1000 for p in parts) and len(parts) == 3
    assert not valid_signature(b"x", None, SECRET)
