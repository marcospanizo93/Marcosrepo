"""Servidor del webhook: recibe DMs de Instagram y responde al instante."""

import asyncio
import json
import logging
from collections import OrderedDict, defaultdict, deque

from fastapi import BackgroundTasks, FastAPI, HTTPException, Query, Request
from fastapi.responses import PlainTextResponse

from .ai import ReplyGenerator
from .config import load_settings
from .instagram import InstagramClient, valid_signature

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("bot")

HISTORY_TURNS = 10  # mensajes recordados por conversación


class Bot:
    def __init__(self, settings, generator=None, instagram=None):
        self.settings = settings
        self.generator = generator or ReplyGenerator(settings.claude_model, settings.business_info)
        self.instagram = instagram or InstagramClient(settings.instagram_access_token, settings.graph_api_version)
        self.history: dict[str, deque] = defaultdict(lambda: deque(maxlen=HISTORY_TURNS))
        self.locks: dict[str, asyncio.Lock] = defaultdict(asyncio.Lock)
        self.seen: OrderedDict[str, None] = OrderedDict()  # evita responder dos veces si Meta reintenta

    def _already_seen(self, mid: str) -> bool:
        if mid in self.seen:
            return True
        self.seen[mid] = None
        if len(self.seen) > 5000:
            self.seen.popitem(last=False)
        return False

    async def handle_message(self, sender_id: str, mid: str, text: str) -> None:
        if self._already_seen(mid):
            return
        async with self.locks[sender_id]:
            history = self.history[sender_id]
            history.append({"role": "user", "content": text})
            reply = await self.generator.reply(_normalize(list(history)))
            history.append({"role": "assistant", "content": reply})
            await self.instagram.send_text(sender_id, reply)
            log.info("Respondido a %s", sender_id)


def _normalize(history: list[dict]) -> list[dict]:
    """Une mensajes seguidos del mismo rol y asegura que empiece por el cliente."""
    merged: list[dict] = []
    for msg in history:
        if merged and merged[-1]["role"] == msg["role"]:
            merged[-1] = {"role": msg["role"], "content": merged[-1]["content"] + "\n" + msg["content"]}
        else:
            merged.append(dict(msg))
    while merged and merged[0]["role"] != "user":
        merged.pop(0)
    return merged


def extract_messages(payload: dict) -> list[tuple[str, str, str]]:
    """Devuelve (sender_id, mid, texto) de cada DM de un cliente en el evento."""
    out = []
    if payload.get("object") != "instagram":
        return out
    for entry in payload.get("entry", []):
        account_id = str(entry.get("id", ""))
        for event in entry.get("messaging", []):
            msg = event.get("message") or {}
            sender = str((event.get("sender") or {}).get("id", ""))
            if not msg or msg.get("is_echo") or msg.get("is_deleted") or sender == account_id:
                continue  # nuestros propios mensajes, borrados, etc.
            text = msg.get("text")
            if not text:
                if msg.get("attachments"):
                    text = "[El cliente envió una foto, audio u otro archivo sin texto]"
                else:
                    continue
            out.append((sender, msg.get("mid", ""), text))
    return out


def create_app(bot: Bot | None = None) -> FastAPI:
    app = FastAPI(title="Instagram auto-reply bot")
    app.state.bot = bot or Bot(load_settings())

    @app.get("/")
    async def health():
        return {"ok": True}

    @app.get("/webhook")
    async def verify(
        mode: str = Query("", alias="hub.mode"),
        token: str = Query("", alias="hub.verify_token"),
        challenge: str = Query("", alias="hub.challenge"),
    ):
        expected = app.state.bot.settings.webhook_verify_token
        if mode == "subscribe" and expected and token == expected:
            return PlainTextResponse(challenge)
        raise HTTPException(status_code=403)

    @app.post("/webhook")
    async def receive(request: Request, background: BackgroundTasks):
        body = await request.body()
        bot = app.state.bot
        if not valid_signature(body, request.headers.get("X-Hub-Signature-256"), bot.settings.instagram_app_secret):
            raise HTTPException(status_code=403)
        try:
            payload = json.loads(body)
        except ValueError:
            raise HTTPException(status_code=400)
        # Respondemos 200 a Meta enseguida y contestamos al cliente en segundo plano.
        for sender, mid, text in extract_messages(payload):
            background.add_task(bot.handle_message, sender, mid, text)
        return {"ok": True}

    return app


app = create_app()
