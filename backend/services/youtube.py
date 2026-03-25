"""
Fetch transcript from a YouTube video.
Uses youtube-transcript-api (no API key needed for public videos with captions).
"""
import re


def _extract_video_id(url: str) -> str:
    patterns = [
        r"(?:v=|youtu\.be/)([a-zA-Z0-9_-]{11})",
        r"(?:embed/)([a-zA-Z0-9_-]{11})",
    ]
    for p in patterns:
        m = re.search(p, url)
        if m:
            return m.group(1)
    raise ValueError("Could not extract video ID from URL")


async def fetch_youtube_transcript(url: str, lang: str = "en") -> dict:
    try:
        from youtube_transcript_api import YouTubeTranscriptApi
    except ImportError:
        raise RuntimeError("youtube-transcript-api is not installed. Run: pip install youtube-transcript-api")

    video_id = _extract_video_id(url)

    try:
        transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)

        # Try requested language first, then auto-generated
        try:
            transcript = transcript_list.find_transcript([lang])
        except Exception:
            transcript = transcript_list.find_generated_transcript([lang, "en"])

        raw = transcript.fetch()

    except Exception as e:
        raise ValueError(f"Could not fetch transcript: {e}. The video may not have captions.")

    segments = [
        {
            "id":    f"t{i}",
            "start": round(item["start"], 2),
            "end":   round(item["start"] + item["duration"], 2),
            "text":  item["text"].strip(),
        }
        for i, item in enumerate(raw)
        if item["text"].strip()
    ]

    full_text = " ".join(s["text"] for s in segments)

    return {"text": full_text, "segments": segments}
