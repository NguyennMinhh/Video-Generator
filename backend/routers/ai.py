"""
AI endpoints: transcription, translation, TTS, YouTube transcript fetch.
Each service reads its API key from the .env file at runtime.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import os

from services.transcribe import transcribe_audio
from services.translate  import translate_segments
from services.tts        import generate_tts
from services.youtube    import fetch_youtube_transcript
from services.storyboard import create_storyboard

router = APIRouter()


class StoryboardRequest(BaseModel):
    text: str
    scene_count: int = 6


@router.post("/storyboard")
async def storyboard(body: StoryboardRequest):
    if not 4 <= body.scene_count <= 8:
        raise HTTPException(status_code=400, detail="Scene count must be between 4 and 8")
    if len(body.text.split()) < 20:
        raise HTTPException(status_code=400, detail="Enter at least 20 words before generating scenes")
    try:
        return {"scenes": await create_storyboard(body.text, body.scene_count)}
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=502, detail="AI storyboard request failed. Check the configured provider and try again.")


# ── Transcription ─────────────────────────────────────────────────────────────

class TranscribeRequest(BaseModel):
    audio_path: str   # path under /uploads/audio/


@router.post("/transcribe")
async def transcribe(body: TranscribeRequest):
    """
    Transcribe audio file → list of segments with timestamps.
    Uses local Whisper by default. Falls back to Whisper API if
    OPENAI_API_KEY is set and LOCAL_WHISPER=false in .env.
    """
    path = f"uploads/audio/{body.audio_path}" if not body.audio_path.startswith("uploads") else body.audio_path
    try:
        segments = await transcribe_audio(path)
        return {"segments": segments}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Translation ───────────────────────────────────────────────────────────────

class TranslateRequest(BaseModel):
    segments: list[dict]   # [{id, text}, ...]
    source_lang: str = "en"
    target_lang: str = "vi"


@router.post("/translate")
async def translate(body: TranslateRequest):
    """
    Translate transcript segments EN → VI using AI API.
    Translation is engaging and natural, not literal.
    """
    if not any(os.getenv(key) for key in ("ANTHROPIC_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY")):
        raise HTTPException(status_code=400, detail="No AI API key configured. Go to Settings to add one.")
    try:
        result = await translate_segments(body.segments, body.source_lang, body.target_lang)
        return {"translations": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Text-to-Speech ────────────────────────────────────────────────────────────

class TTSRequest(BaseModel):
    text: str
    voice_id: Optional[str] = None


@router.post("/tts")
async def tts(body: TTSRequest):
    """
    Generate speech audio from text.
    Supports ElevenLabs (ELEVENLABS_API_KEY), OpenAI TTS (OPENAI_API_KEY),
    or Google TTS (GOOGLE_TTS_API_KEY) — whichever is configured.
    """
    try:
        result = await generate_tts(body.text, body.voice_id)
        return result   # { url, duration_seconds }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tts/voices")
async def list_voices():
    """Return available voices for the configured TTS provider."""
    try:
        from services.tts import list_available_voices
        voices = await list_available_voices()
        return {"voices": voices}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── YouTube Transcript ────────────────────────────────────────────────────────

class YoutubeRequest(BaseModel):
    url: str
    lang: str = "en"


@router.post("/youtube-transcript")
async def youtube_transcript(body: YoutubeRequest):
    """
    Fetch transcript from a YouTube video URL.
    Returns plain text and optionally timestamped segments.
    """
    try:
        result = await fetch_youtube_transcript(body.url, body.lang)
        return result   # { text, segments }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
