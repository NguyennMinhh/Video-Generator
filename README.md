# Shorts Generator

Local tool for creating short storytelling videos from images, story content, AI subtitles, and music.

## Fast workflow

1. Create a project and upload at least one image in **Images**.
2. Paste a story in **Content**. Optionally enable EN→VI translation and narration generation (requires the corresponding API keys).
3. Click **Auto-build from story + images**. The app splits the story into timed subtitles and fits the image durations to the story or generated narration. Review subtitle timing before export; the timing is estimated from word count, not word-level speech alignment.
4. Preview and export the MP4. Export supports cut, fade, slide-left, slide-up, and zoom-blend transitions, plus music, voice, and timed sound effects.
5. Click **Save template** to reuse the visual style, transition, and background music in a new project. Pick the template on the home screen, then supply fresh images and story text.

The app also accepts a YouTube URL when that public video has a transcript. API features require your own keys. FFmpeg must be available on `PATH`, or set `FFMPEG_BINARY` to the executable path.

## Requirements

- Python 3.10+
- Node.js 18+
- FFmpeg — install with: `winget install FFmpeg`

## Setup

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate

pip install -r requirements.txt

# For local transcription (free, offline):
pip install openai-whisper

# Copy env file
copy .env.example .env
# Edit .env and add your API keys
```

### 2. Frontend

```bash
cd frontend
npm install
```

## Run

Open two terminals:

**Terminal 1 — Backend:**
```bash
cd backend
venv\Scripts\activate
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Then open: http://localhost:5173

## API Keys

Go to **Settings / API Keys** in the app, or edit `backend/.env` directly.

| Key | Purpose | Required? |
|-----|---------|-----------|
| `ANTHROPIC_API_KEY` | Translation EN→VI | Yes (for translation) |
| `OPENAI_API_KEY` | Alternative AI + Whisper API | Optional |
| `ELEVENLABS_API_KEY` | Text-to-speech | Optional |
| `GOOGLE_TTS_API_KEY` | Text-to-speech (Google) | Optional |

Transcription works offline with local Whisper (no key needed). First run downloads ~150MB model.

## File Structure

```
shorts-generator/
├── backend/
│   ├── main.py              # FastAPI app
│   ├── database.py          # SQLite models
│   ├── routers/             # API route handlers
│   ├── services/            # Business logic (export, AI, TTS)
│   ├── uploads/             # Uploaded images and audio
│   ├── exports/             # Rendered MP4 output
│   └── shorts_generator.db  # SQLite database (auto-created)
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── home/        # Home screen
│       │   └── editor/      # Editor + tabs
│       ├── store/
│       │   └── editorStore.js  # All editor state (Zustand)
│       └── api/client.js    # Backend fetch wrapper
└── BUILD_SPEC.md            # Product specification
```
