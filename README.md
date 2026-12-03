# Shorts Generator

A local web app for turning a written story into a short video. It can suggest a photo for each scene, build a first cut with timed subtitles, add narration and music, and render an MP4. You review the scenes and timing before export.

**Stack:** React, Vite, Tailwind CSS and Zustand · FastAPI and SQLite · FFmpeg · optional AI and Pixabay APIs.

## What you can do

| Step | Available features |
| --- | --- |
| Plan | Paste a story or import captions from a public YouTube video. Optionally translate English text to Vietnamese. |
| Find visuals | Ask AI to split a story of at least 20 words into 4–8 scenes and suggest Pixabay photos; edit each search phrase and choose one photo per scene. You can also upload your own images. |
| Build a draft | Distribute image time and create subtitle segments from the story. Optionally generate narration with text-to-speech. |
| Edit | Adjust image duration, motion and color; choose a transition, title, subtitle style and overlays; add background music, voice and timed sound effects. |
| Reuse and export | Preview the timeline, save a visual template, and render an MP4 with FFmpeg. Projects start in vertical format; the spec and API also support horizontal format. |

The app runs locally and stores projects in SQLite. Uploaded media, selected Pixabay photos and exported videos stay on your machine. **You can use your own images and edit/export without an AI or Pixabay key.**

## Quick start

You need **Python 3.10+**, **Node.js 18+**, and [FFmpeg](https://ffmpeg.org/download.html) on your `PATH`. Check FFmpeg with `ffmpeg -version`. Run the backend and frontend in separate terminals from the repository root.

### 1. Start the backend

On Windows PowerShell:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env
.\venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

On macOS or Linux:

```bash
cd backend
python3 -m venv venv
venv/bin/python -m pip install -r requirements.txt
cp .env.example .env
venv/bin/python -m uvicorn main:app --reload --port 8000
```

### 2. Start the frontend

In a **new terminal**, from the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. The API is at **http://localhost:8000**; its interactive documentation is at **http://localhost:8000/docs**. If you use a different backend URL, set `VITE_API_URL` in `frontend/.env` (see `frontend/.env.example`).

## Make your first video

1. Click **New Project**, then paste your script in **Content**.
2. Choose one image path:
   - **Your own images:** upload images in **Images**, then click **Auto-build from story + images** in **Content**.
   - **Suggested images:** add an AI key and a Pixabay key in **Settings / API Keys**. In **Scenes**, generate 4–8 scenes, review or change each search phrase, select one photo per scene, and import them into the timeline. Importing replaces the current image timeline and creates a subtitle draft.
3. Review the image durations and subtitle timing. Add a title, background music, sound effects or a voice track if needed. You can generate narration from text when a TTS provider is configured.
4. Preview the result, click **Save**, then **Export**. The modal shows the output path; the MP4 is saved in `backend/exports/` when the backend runs from `backend/`.

**Timing is an estimate:** the automatic draft allocates time by word count or narration length. The canvas preview may differ from the FFmpeg render, so check the exported MP4 before sharing it.

## Optional services

Enter keys in **Settings / API Keys** or edit `backend/.env`. The app selects the first configured provider in each group.

| Capability | Configuration |
| --- | --- |
| AI scene planning and EN→VI translation | One of `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` or `OPENAI_API_KEY` (priority in that order). |
| Pixabay photo search and import | `PIXABAY_API_KEY`. Selected images retain creator and source links in the project. |
| Generated narration | `ELEVENLABS_API_KEY`, `OPENAI_API_KEY` or `GOOGLE_TTS_API_KEY` (priority in that order). |
| Public YouTube captions | No API key required, but the video must have an available transcript. |
| Audio transcription API | Install `openai-whisper` for local transcription, or set `LOCAL_WHISPER=false` and `OPENAI_API_KEY` for the Whisper API. This endpoint is not yet connected to a dedicated UI flow. |

The sample `backend/.env.example` lists all supported settings. API keys are saved in `backend/.env`, which is ignored by Git. When using a non-default frontend origin, also set `CORS_ORIGINS` in that file. If FFmpeg is not on your `PATH`, set `FFMPEG_BINARY` to its executable path before starting the backend.

## How it works

The React editor keeps the current video specification in Zustand. FastAPI stores each project and template in SQLite, and serves uploaded media from `backend/uploads/`. Scene planning calls a configured AI provider; Pixabay is queried for photo suggestions and downloads only the photos you select. Export runs an FFmpeg job that joins the images, mixes audio, burns in title and subtitles, and writes an MP4 to `backend/exports/`.

The project is designed for local use. It has no user accounts or access controls. Template creation is available in the editor; the API also exposes template management. The export modal shows the file path rather than a download button; the API provides `GET /api/export/{job_id}/download`.

## Checks and documentation

From `backend/`, run:

```bash
python -m unittest discover -s tests -v
```

From `frontend/`, run:

```bash
npm run build
```

The unit tests cover storyboard boundaries, Pixabay response caching, source metadata and download validation with mocked external responses. Live AI and Pixabay calls require your own keys.

For feature-by-feature behavior and implementation details, see [Functional Design and Detailed Design](doc/README.md). `BUILD_SPEC.md` records the original product plan and includes ideas that are not yet implemented.

Questions or bugs: [open an issue](https://github.com/NguyennMinhh/Video-Generator/issues). Maintained by [NguyennMinhh](https://github.com/NguyennMinhh).
