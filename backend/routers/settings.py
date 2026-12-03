"""
API key management. Reads/writes to the .env file in the backend directory.
Keys are never returned to the frontend — only a masked version to confirm they're set.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path
from typing import Optional
import os, re

router = APIRouter()
ENV_FILE = Path(__file__).parent.parent / ".env"


def _read_env() -> dict:
    if not ENV_FILE.exists():
        return {}
    result = {}
    for line in ENV_FILE.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, _, val = line.partition("=")
            result[key.strip()] = val.strip()
    return result


def _write_env(data: dict):
    lines = []
    for key, val in data.items():
        lines.append(f"{key}={val}")
    ENV_FILE.write_text("\n".join(lines) + "\n")


def _mask(val: str) -> str:
    if len(val) <= 8:
        return "••••••••"
    return val[:4] + "••••••••" + val[-4:]


KNOWN_KEYS = [
    "ANTHROPIC_API_KEY",
    "GEMINI_API_KEY",
    "OPENAI_API_KEY",
    "ELEVENLABS_API_KEY",
    "GOOGLE_TTS_API_KEY",
    "YOUTUBE_API_KEY",
    "PIXABAY_API_KEY",
    "LOCAL_WHISPER",       # true | false
    "WHISPER_MODEL",       # base | small | medium
]


@router.get("")
def get_settings():
    """Return which keys are set (masked values, not plaintext)."""
    env = _read_env()
    result = {}
    for key in KNOWN_KEYS:
        val = env.get(key, "")
        result[key] = {
            "set":    bool(val),
            "masked": _mask(val) if val else "",
        }
    return result


class SaveSettingsRequest(BaseModel):
    keys: dict[str, str]   # { "ANTHROPIC_API_KEY": "sk-ant-...", ... }


@router.post("")
def save_settings(body: SaveSettingsRequest):
    """Save/update API keys to .env file."""
    env = _read_env()
    for key, val in body.keys.items():
        if key not in KNOWN_KEYS:
            raise HTTPException(status_code=400, detail=f"Unknown key: {key}")
        if val:
            env[key] = val
        elif key in env:
            del env[key]
    _write_env(env)
    # Reload into process environment
    for key, val in env.items():
        os.environ[key] = val
    return {"ok": True}


@router.post("/test/{key_name}")
def test_connection(key_name: str):
    """
    Test that the configured API key actually works.
    Returns { ok: bool, message: str }
    """
    env = _read_env()
    val = env.get(key_name, "")
    if not val:
        return {"ok": False, "message": f"{key_name} is not set"}

    try:
        if key_name == "ANTHROPIC_API_KEY":
            import anthropic
            client = anthropic.Anthropic(api_key=val)
            client.models.list()
            return {"ok": True, "message": "Connected to Anthropic"}

        if key_name == "GEMINI_API_KEY":
            import google.generativeai as genai
            genai.configure(api_key=val)
            list(genai.list_models())
            return {"ok": True, "message": "Connected to Google Gemini"}

        if key_name == "OPENAI_API_KEY":
            import openai
            client = openai.OpenAI(api_key=val)
            client.models.list()
            return {"ok": True, "message": "Connected to OpenAI"}

        if key_name == "ELEVENLABS_API_KEY":
            import requests
            r = requests.get("https://api.elevenlabs.io/v1/voices",
                             headers={"xi-api-key": val}, timeout=5)
            if r.ok:
                return {"ok": True, "message": "Connected to ElevenLabs"}
            return {"ok": False, "message": f"ElevenLabs returned {r.status_code}"}

        if key_name == "PIXABAY_API_KEY":
            import requests
            r = requests.get("https://pixabay.com/api/",
                             params={"key": val, "q": "nature", "per_page": 3},
                             timeout=10)
            return {"ok": r.ok, "message": "Connected to Pixabay" if r.ok
                    else f"Pixabay returned {r.status_code}"}

        return {"ok": True, "message": f"{key_name} is set (no test available)"}

    except Exception as e:
        return {"ok": False, "message": str(e)}
