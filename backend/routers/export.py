"""
Video export: takes the full editor spec and renders an MP4 using FFmpeg.
Runs synchronously in a background thread (no queue needed for local use).
"""
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
import uuid, threading

from database import get_db, ExportJob, DATABASE_URL
from services.export import render_video

router = APIRouter()

# In-memory job state (supplements the DB for progress updates)
_jobs: dict[str, dict] = {}


class ExportRequest(BaseModel):
    project_id: str
    spec_json:  str     # full editor state JSON
    output_name: str    # desired output filename (without extension)


def _run_export(job_id: str, spec_json: str, output_name: str, db_url: str):
    """Runs in a background thread. Updates job status in DB."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine  = create_engine(db_url, connect_args={"check_same_thread": False})
    Session = sessionmaker(bind=engine)
    db = Session()

    try:
        job = db.query(ExportJob).filter(ExportJob.id == job_id).first()
        job.status   = "processing"
        job.progress = 10
        db.commit()

        def on_progress(pct: int):
            job.progress = pct
            db.commit()
            _jobs[job_id]["progress"] = pct

        output_path = render_video(spec_json, output_name, on_progress)

        job.status      = "done"
        job.progress    = 100
        job.output_path = output_path
        db.commit()
        _jobs[job_id] = {"status": "done", "progress": 100, "output_path": output_path}

    except Exception as e:
        job = db.query(ExportJob).filter(ExportJob.id == job_id).first()
        job.status = "failed"
        job.error  = str(e)
        db.commit()
        _jobs[job_id] = {"status": "failed", "error": str(e)}
    finally:
        db.close()


@router.post("")
def start_export(body: ExportRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    job = ExportJob(project_id=body.project_id)
    db.add(job)
    db.commit()
    db.refresh(job)

    _jobs[job.id] = {"status": "pending", "progress": 0}

    thread = threading.Thread(
        target=_run_export,
        args=(job.id, body.spec_json, body.output_name, DATABASE_URL),
        daemon=True
    )
    thread.start()

    return {"job_id": job.id}


@router.get("/{job_id}/status")
def job_status(job_id: str, db: Session = Depends(get_db)):
    # Check in-memory first for live progress, fall back to DB
    if job_id in _jobs:
        return _jobs[job_id]
    job = db.query(ExportJob).filter(ExportJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return {
        "status":      job.status,
        "progress":    job.progress,
        "output_path": job.output_path,
        "error":       job.error,
    }


@router.get("/{job_id}/download")
def download(job_id: str, db: Session = Depends(get_db)):
    job = db.query(ExportJob).filter(ExportJob.id == job_id).first()
    if not job or job.status != "done":
        raise HTTPException(status_code=404, detail="Export not ready")
    return FileResponse(job.output_path, media_type="video/mp4", filename=f"{job_id}.mp4")
