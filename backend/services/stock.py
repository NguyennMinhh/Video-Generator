"""Pixabay photo search and server-side import with source metadata."""
import hashlib
import json
import os
import time
import uuid
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import requests

API_URL = "https://pixabay.com/api/"
CACHE_DIR = Path("uploads/stock_cache")
IMAGE_DIR = Path("uploads/images")
MAX_IMAGE_BYTES = 15 * 1024 * 1024


class StockError(RuntimeError):
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.status_code = status_code


def _pixabay_url(value: str) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parsed = urlsplit(value)
        port = parsed.port
    except ValueError:
        return False
    host = parsed.hostname or ""
    return (parsed.scheme == "https" and not parsed.username and not parsed.password
            and port in (None, 443)
            and (host == "pixabay.com" or host.endswith(".pixabay.com")))


def _cached_api_request(params: dict) -> dict:
    key = os.getenv("PIXABAY_API_KEY", "").strip()
    if not key:
        raise StockError("Add a Pixabay API key in Settings to search photos", 400)

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(json.dumps(params, sort_keys=True).encode()).hexdigest()
    cache_file = CACHE_DIR / f"{digest}.json"
    if cache_file.exists() and time.time() - cache_file.stat().st_mtime < 86400:
        try:
            cached = json.loads(cache_file.read_text(encoding="utf-8"))
            if isinstance(cached, dict) and isinstance(cached.get("hits"), list):
                return cached
        except (OSError, ValueError):
            pass

    try:
        response = requests.get(API_URL, params={"key": key, **params}, timeout=15,
                                allow_redirects=False)
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict) or not isinstance(payload.get("hits"), list):
            raise StockError("Pixabay returned an unexpected response")
    except requests.RequestException as exc:
        raise StockError(f"Pixabay search failed ({type(exc).__name__})") from exc
    except ValueError as exc:
        raise StockError("Pixabay returned invalid JSON") from exc

    temporary = CACHE_DIR / f".{digest}.{uuid.uuid4().hex}.tmp"
    try:
        temporary.write_text(json.dumps(payload), encoding="utf-8")
        os.replace(temporary, cache_file)
    finally:
        temporary.unlink(missing_ok=True)
    return payload


def _public_photo(hit: dict) -> dict | None:
    if not isinstance(hit, dict):
        return None
    try:
        photo_id = int(hit["id"])
    except (KeyError, TypeError, ValueError):
        return None
    preview = hit.get("webformatURL") or hit.get("previewURL")
    image = hit.get("largeImageURL") or hit.get("webformatURL")
    page = hit.get("pageURL")
    if not all(_pixabay_url(url) for url in (preview, image, page)):
        return None
    return {
        "id": photo_id,
        "preview_url": preview,
        "source_url": page,
        "creator": str(hit.get("user") or "Unknown creator")[:120],
        "width": hit.get("imageWidth"),
        "height": hit.get("imageHeight"),
    }


def search_photos(keyword: str, orientation: str = "vertical") -> list[dict]:
    query = keyword.strip()
    if not 2 <= len(query) <= 100:
        raise StockError("Search keyword must be 2–100 characters", 400)
    if orientation not in ("vertical", "horizontal"):
        raise StockError("Invalid image orientation", 400)
    payload = _cached_api_request({
        "q": query,
        "image_type": "photo",
        "orientation": orientation,
        "safesearch": "true",
        "per_page": 6,
    })
    return [photo for hit in payload["hits"] if (photo := _public_photo(hit))]


def import_photo(photo_id: int) -> dict:
    if photo_id <= 0:
        raise StockError("Invalid Pixabay photo ID", 400)
    payload = _cached_api_request({"id": photo_id})
    hit = next((item for item in payload["hits"]
                if isinstance(item, dict) and str(item.get("id")) == str(photo_id)), None)
    photo = _public_photo(hit)
    if not photo:
        raise StockError("Photo is no longer available from Pixabay")
    image_url = hit.get("largeImageURL") or hit.get("webformatURL")

    response = None
    try:
        for _ in range(4):
            response = requests.get(image_url, timeout=30, stream=True, allow_redirects=False)
            if response.status_code not in (301, 302, 303, 307, 308):
                break
            next_url = urljoin(image_url, response.headers.get("Location", ""))
            response.close()
            response = None
            if not _pixabay_url(next_url):
                raise StockError("Pixabay redirected to an untrusted image host")
            image_url = next_url
        else:
            raise StockError("Pixabay image redirected too many times")
        response.raise_for_status()
        IMAGE_DIR.mkdir(parents=True, exist_ok=True)
        file_id = str(uuid.uuid4())
        temporary = IMAGE_DIR / f".{file_id}.part"
        size = 0
        try:
            with temporary.open("wb") as output:
                for chunk in response.iter_content(64 * 1024):
                    size += len(chunk)
                    if size > MAX_IMAGE_BYTES:
                        raise StockError("Pixabay image is too large")
                    output.write(chunk)
            signature = temporary.read_bytes()[:12]
            if signature.startswith(b"\xff\xd8\xff"):
                extension = ".jpg"
            elif signature.startswith(b"\x89PNG\r\n\x1a\n"):
                extension = ".png"
            elif signature[:4] == b"RIFF" and signature[8:12] == b"WEBP":
                extension = ".webp"
            else:
                raise StockError("Pixabay returned an unsupported image format")
            destination = IMAGE_DIR / f"{file_id}{extension}"
            os.replace(temporary, destination)
        finally:
            temporary.unlink(missing_ok=True)
    except requests.RequestException as exc:
        raise StockError(f"Pixabay image download failed ({type(exc).__name__})") from exc
    finally:
        if response is not None:
            response.close()

    return {
        "file_id": file_id,
        "filename": f"Pixabay {photo_id}{extension}",
        "url": f"/uploads/images/{destination.name}",
        "path": str(destination),
        "source": {
            "provider": "Pixabay",
            "asset_id": photo_id,
            "page_url": photo["source_url"],
            "creator": photo["creator"],
        },
    }
