from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from database import init_db
from routers import projects, media, ai, export, settings, templates, tags


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Shorts Generator API", lifespan=lifespan)

_cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _cors_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# StaticFiles checks these paths before the lifespan hook runs.
os.makedirs("uploads", exist_ok=True)
os.makedirs("exports", exist_ok=True)

# Serve uploaded files directly
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
app.mount("/exports", StaticFiles(directory="exports"), name="exports")

app.include_router(projects.router,  prefix="/api/projects",  tags=["projects"])
app.include_router(media.router,     prefix="/api/media",     tags=["media"])
app.include_router(ai.router,        prefix="/api/ai",        tags=["ai"])
app.include_router(export.router,    prefix="/api/export",    tags=["export"])
app.include_router(settings.router,  prefix="/api/settings",  tags=["settings"])
app.include_router(templates.router, prefix="/api/templates", tags=["templates"])
app.include_router(tags.router,      prefix="/api/tags",      tags=["tags"])


@app.get("/api/health")
def health():
    return {"status": "ok"}
