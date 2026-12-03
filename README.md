# Shorts Generator

Local tool for creating short storytelling videos from images, story content, AI subtitles, and music.

## Fast workflow

1. Create a project and upload at least one image in **Images**.
2. Paste a story in **Content**. Optionally enable EN→VI translation and narration generation (requires the corresponding API keys).
3. Click **Auto-build from story + images**. The app splits the story into timed subtitles and fits the image durations to the story or generated narration. Review subtitle timing before export; the timing is estimated from word count, not word-level speech alignment.
4. Preview and export the MP4. Export supports cut, fade, slide-left, slide-up, and zoom-blend transitions, plus music, voice, and timed sound effects.
5. Click **Save template** to reuse the visual style, transition, and background music in a new project. Pick the template on the home screen, then supply fresh images and story text.

### Find images by story scene

In **Settings**, add a key for Anthropic, Gemini, or OpenAI and a `PIXABAY_API_KEY`. Paste a story of at least 20 words in **Content**, then open **Scenes** and click **Generate scenes + find photos**. The app divides the story into 4–8 ordered scenes, asks AI for a visual search phrase for each scene, and searches Pixabay for portrait or landscape photos. Edit a phrase and search again if the results are unsuitable. Select one photo per scene, then click **Import** to replace the image timeline and create a subtitle draft. The selected photos are downloaded to local storage; each image keeps its Pixabay source link and creator in the saved project. Review image and subtitle timing before export.

Pixabay photos are attributed in the Scenes and Images views. Search responses are cached for 24 hours, and only selected photos are downloaded. If you do not have a Pixabay key, you can still upload your own images in **Images**.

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

## Checks

Run `python -m unittest discover -s tests` from `backend/` to check storyboard boundaries, stock-photo metadata, caching, and download validation. Run `npm run build` from `frontend/` to verify the UI bundle. The external AI and Pixabay calls require your own keys; the automated checks use mocked responses.

## API Keys

Go to **Settings / API Keys** in the app, or edit `backend/.env` directly.

| Key | Purpose | Required? |
|-----|---------|-----------|
| `ANTHROPIC_API_KEY` | Translation EN→VI | Yes (for translation) |
| `OPENAI_API_KEY` | Alternative AI + Whisper API | Optional |
| `ELEVENLABS_API_KEY` | Text-to-speech | Optional |
| `GOOGLE_TTS_API_KEY` | Text-to-speech (Google) | Optional |
| `PIXABAY_API_KEY` | Scene-based stock photo search | Optional |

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
