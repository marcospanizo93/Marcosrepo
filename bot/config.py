"""Configuración leída de variables de entorno (archivo .env)."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    instagram_access_token: str
    instagram_app_secret: str
    webhook_verify_token: str
    claude_model: str
    business_info: str
    graph_api_version: str


def load_settings() -> Settings:
    info_path = Path(os.getenv("BUSINESS_INFO_FILE", "negocio.md"))
    business_info = info_path.read_text(encoding="utf-8") if info_path.exists() else ""
    return Settings(
        instagram_access_token=os.getenv("INSTAGRAM_ACCESS_TOKEN", ""),
        instagram_app_secret=os.getenv("INSTAGRAM_APP_SECRET", ""),
        webhook_verify_token=os.getenv("WEBHOOK_VERIFY_TOKEN", ""),
        claude_model=os.getenv("CLAUDE_MODEL", "claude-opus-5-5"),
        business_info=business_info,
        graph_api_version=os.getenv("GRAPH_API_VERSION", "v23.0"),
    )
