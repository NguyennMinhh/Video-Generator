"""
Handles all file uploads: images, audio files.
Files are stored in /uploads/{type}/{uuid}_{original_name}
"""
from fastapi import APIRouter, UploadFile, File, HTTPException
from pathlib import Path
import shutil, uuid, mimetypes
from pydantic import BaseModel
from services.stock import StockError, search_photos, import_photo

router = APIRouter()

UPLOAD_DIR = Path("uploads")
ALLOWED_IMAGE = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_AUDIO = {".mp3", ".wav", ".ogg", ".m4a"}


def save_file(upload: UploadFile, subfolder: str) -> dict:
    ext = Path(upload.filename).suffix.lower()
    file_id = str(uuid.uuid4())
    filename = f"{file_id}{ext}"
    dest = UPLOAD_DIR / subfolder / filename
    dest.parent.mkdir(parents=True, exist_ok=True)

    with dest.open("wb") as f:
        shutil.copyfileobj(upload.file, f)

    return {
        "file_id": file_id,
        "filename": upload.filename,
        "url": f"/uploads/{subfolder}/{filename}",
        "path": str(dest),
    }


@router.post("/image")
async def upload_image(file: UploadFile = File(...)):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_IMAGE:
        raise HTTPException(status_code=400, detail=f"Unsupported image format: {ext}")
    return save_file(file, "images")


@router.post("/audio")
async def upload_audio(file: UploadFile = File(...)):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_AUDIO:
        raise HTTPException(status_code=400, detail=f"Unsupported audio format: {ext}")
    return save_file(file, "audio")


@router.get("/stock/search")
def stock_search(q: str, orientation: str = "vertical"):
    try:
        return {"photos": search_photos(q, orientation)}
    except StockError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc))


class StockImportRequest(BaseModel):
    photo_id: int


@router.post("/stock/import")
def stock_import(body: StockImportRequest):
    try:
        return import_photo(body.photo_id)
    except StockError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc))


ALLOWED_SUBFOLDERS = {"images", "audio", "tts"}

@router.delete("/{subfolder}/{filename}")
async def delete_file(subfolder: str, filename: str):
    if subfolder not in ALLOWED_SUBFOLDERS:
        raise HTTPException(status_code=400, detail="Invalid subfolder")
    # Prevent path traversal: filename must not contain directory separators
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    path = (UPLOAD_DIR / subfolder / filename).resolve()
    # Ensure the resolved path stays within UPLOAD_DIR
    if not str(path).startswith(str(UPLOAD_DIR.resolve())):
        raise HTTPException(status_code=400, detail="Invalid path")
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    path.unlink()
    return {"ok": True}
