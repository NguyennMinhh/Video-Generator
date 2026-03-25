"""
Transcription service.
- Default: local openai-whisper (free, offline)
- If LOCAL_WHISPER=false and OPENAI_API_KEY is set: uses Whisper API
"""
import os
from typing import Any


async def transcribe_audio(audio_path: str, language: str | None = None) -> list[dict]:
    use_local = os.getenv("LOCAL_WHISPER", "true").lower() != "false"

    if use_local:
        return _local_whisper(audio_path, language)
    else:
        return await _api_whisper(audio_path, language)


def _local_whisper(audio_path: str, language: str | None) -> list[dict]:
    try:
        import whisper
    except ImportError:
        raise RuntimeError("openai-whisper is not installed. Run: pip install openai-whisper")

    model_name = os.getenv("WHISPER_MODEL", "base")
    model = whisper.load_model(model_name)
    result = model.transcribe(audio_path, language=language)

    return [
        {
            "id":    f"t{i}",
            "start": round(seg["start"], 2),
            "end":   round(seg["end"],   2),
            "text":  seg["text"].strip(),
        }
        for i, seg in enumerate(result["segments"])
        if seg["text"].strip()
    ]


async def _api_whisper(audio_path: str, language: str | None) -> list[dict]:
    import openai
    client = openai.AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

    with open(audio_path, "rb") as f:
        response = await client.audio.transcriptions.create(
            model="whisper-1",
            file=f,
            language=language,
            response_format="verbose_json",
            timestamp_granularities=["segment"],
        )

    return [
        {
            "id":    f"t{i}",
            "start": round(seg.start, 2),
            "end":   round(seg.end,   2),
            "text":  seg.text.strip(),
        }
        for i, seg in enumerate(response.segments)
        if seg.text.strip()
    ]
