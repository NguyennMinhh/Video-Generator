"""
Text-to-Speech service.
Provider is chosen based on which API key is configured:
  1. ElevenLabs  (ELEVENLABS_API_KEY)
  2. OpenAI TTS  (OPENAI_API_KEY)
  3. Google TTS  (GOOGLE_TTS_API_KEY)
"""
import os, uuid
from pathlib import Path

OUTPUT_DIR = Path("uploads/tts")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def _detect_provider() -> str | None:
    if os.getenv("ELEVENLABS_API_KEY"):
        return "elevenlabs"
    if os.getenv("OPENAI_API_KEY"):
        return "openai"
    if os.getenv("GOOGLE_TTS_API_KEY"):
        return "google"
    return None


async def generate_tts(text: str, voice_id: str | None = None) -> dict:
    provider = _detect_provider()
    if not provider:
        raise RuntimeError("No TTS API key configured. Add one in Settings.")

    out_path = OUTPUT_DIR / f"{uuid.uuid4()}.mp3"

    if provider == "elevenlabs":
        await _elevenlabs(text, voice_id, out_path)
    elif provider == "openai":
        await _openai_tts(text, voice_id, out_path)
    elif provider == "google":
        await _google_tts(text, voice_id, out_path)

    # Get duration via mutagen if available, else estimate
    duration = _get_duration(out_path)

    return {
        "url":              f"/uploads/tts/{out_path.name}",
        "path":             str(out_path),
        "duration_seconds": duration,
    }


async def list_available_voices() -> list[dict]:
    provider = _detect_provider()
    if provider == "elevenlabs":
        return await _elevenlabs_voices()
    if provider == "openai":
        return [
            {"id": "alloy",   "name": "Alloy"},
            {"id": "echo",    "name": "Echo"},
            {"id": "fable",   "name": "Fable"},
            {"id": "onyx",    "name": "Onyx"},
            {"id": "nova",    "name": "Nova"},
            {"id": "shimmer", "name": "Shimmer"},
        ]
    return []


def _get_duration(path: Path) -> float:
    try:
        from mutagen.mp3 import MP3
        return MP3(str(path)).info.length
    except Exception:
        # Rough estimate: ~150 words/min
        return 0.0


async def _elevenlabs(text: str, voice_id: str | None, out_path: Path):
    import requests
    vid = voice_id or "21m00Tcm4TlvDq8ikWAM"   # default: Rachel
    r = requests.post(
        f"https://api.elevenlabs.io/v1/text-to-speech/{vid}",
        headers={"xi-api-key": os.getenv("ELEVENLABS_API_KEY"), "Content-Type": "application/json"},
        json={"text": text, "model_id": "eleven_multilingual_v2"},
    )
    r.raise_for_status()
    out_path.write_bytes(r.content)


async def _elevenlabs_voices() -> list[dict]:
    import requests
    r = requests.get(
        "https://api.elevenlabs.io/v1/voices",
        headers={"xi-api-key": os.getenv("ELEVENLABS_API_KEY")},
    )
    r.raise_for_status()
    return [{"id": v["voice_id"], "name": v["name"]} for v in r.json().get("voices", [])]


async def _openai_tts(text: str, voice_id: str | None, out_path: Path):
    import openai
    client = openai.AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    voice  = voice_id or "nova"
    response = await client.audio.speech.create(model="tts-1", voice=voice, input=text)
    out_path.write_bytes(response.content)


async def _google_tts(text: str, voice_id: str | None, out_path: Path):
    import requests
    key = os.getenv("GOOGLE_TTS_API_KEY")
    r = requests.post(
        "https://texttospeech.googleapis.com/v1/text:synthesize",
        headers={"X-Goog-Api-Key": key, "Content-Type": "application/json"},
        json={
            "input":       {"text": text},
            "voice":       {"languageCode": "vi-VN", "name": voice_id or "vi-VN-Wavenet-A"},
            "audioConfig": {"audioEncoding": "MP3"},
        },
    )
    r.raise_for_status()
    import base64
    out_path.write_bytes(base64.b64decode(r.json()["audioContent"]))
