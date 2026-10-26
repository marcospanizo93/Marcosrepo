"""Llamadas a la API de Instagram (enviar mensajes) y verificación de firma."""

import hashlib
import hmac
import logging

import httpx

log = logging.getLogger(__name__)

MAX_MESSAGE_CHARS = 1000  # límite de Instagram por mensaje de texto


def valid_signature(body: bytes, signature_header: str | None, app_secret: str) -> bool:
    """Comprueba la cabecera X-Hub-Signature-256 que firma Meta."""
    if not app_secret:
        return True  # sin secreto configurado no se puede verificar (solo para pruebas)
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = hmac.new(app_secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header.removeprefix("sha256="))


def split_message(text: str, limit: int = MAX_MESSAGE_CHARS) -> list[str]:
    parts = []
    while len(text) > limit:
        cut = text.rfind(" ", 0, limit)
        cut = cut if cut > 0 else limit
        parts.append(text[:cut].strip())
        text = text[cut:].strip()
    if text:
        parts.append(text)
    return parts


class InstagramClient:
    def __init__(self, access_token: str, api_version: str, http: httpx.AsyncClient | None = None):
        self.url = f"https://graph.instagram.com/{api_version}/me/messages"
        self.headers = {"Authorization": f"Bearer {access_token}"}
        self.http = http or httpx.AsyncClient(timeout=15)

    async def send_text(self, recipient_id: str, text: str) -> None:
        for part in split_message(text):
            resp = await self.http.post(
                self.url,
                headers=self.headers,
                json={"recipient": {"id": recipient_id}, "message": {"text": part}},
            )
            if resp.status_code >= 400:
                log.error("Instagram: error al enviar (%s): %s", resp.status_code, resp.text)
                return
