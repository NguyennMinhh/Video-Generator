from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import json

from database import get_db, Project, Tag, ProjectTag, Template

router = APIRouter()


class ProjectCreate(BaseModel):
    name: str
    orientation: str = "vertical"   # vertical | horizontal
    template_id: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    spec_json: Optional[str] = None
    tags: Optional[list[str]] = None


def project_to_dict(p: Project) -> dict:
    return {
        "id":          p.id,
        "name":        p.name,
        "orientation": p.orientation,
        "spec_json":   p.spec_json,
        "thumbnail":   p.thumbnail,
        "template_id": p.template_id,
        "tags":        [pt.tag.name for pt in p.tags],
        "created_at":  p.created_at.isoformat(),
        "updated_at":  p.updated_at.isoformat(),
    }


@router.get("")
def list_projects(db: Session = Depends(get_db)):
    projects = db.query(Project).order_by(Project.updated_at.desc()).all()
    return [project_to_dict(p) for p in projects]


@router.post("")
def create_project(body: ProjectCreate, db: Session = Depends(get_db)):
    spec_json = "{}"
    orientation = body.orientation
    if body.template_id:
        template = db.query(Template).filter(Template.id == body.template_id).first()
        if not template:
            raise HTTPException(status_code=404, detail="Template not found")
        try:
            spec = json.loads(template.config_json)
            if not isinstance(spec, dict):
                raise ValueError("Template config must be an object")
        except (ValueError, TypeError) as exc:
            raise HTTPException(status_code=400, detail=f"Invalid template: {exc}")
        orientation = spec.get("orientation", orientation)
        spec_json = json.dumps(spec)
    project = Project(name=body.name, orientation=orientation,
                      template_id=body.template_id, spec_json=spec_json)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project_to_dict(project)


@router.get("/{project_id}")
def get_project(project_id: str, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return project_to_dict(p)


@router.patch("/{project_id}")
def update_project(project_id: str, body: ProjectUpdate, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    if body.name is not None:
        p.name = body.name
    if body.spec_json is not None:
        p.spec_json = body.spec_json
        # Update thumbnail from first image in spec
        try:
            spec = json.loads(body.spec_json)
            images = spec.get("images", [])
            if images:
                p.thumbnail = images[0].get("url")
        except Exception:
            pass

    if body.tags is not None:
        # Remove old tags
        db.query(ProjectTag).filter(ProjectTag.project_id == project_id).delete()
        # Upsert tags
        for tag_name in body.tags[:10]:   # max 10
            name = tag_name.lower().replace(" ", "-")
            tag = db.query(Tag).filter(Tag.name == name).first()
            if not tag:
                tag = Tag(name=name)
                db.add(tag)
                db.flush()
            db.add(ProjectTag(project_id=project_id, tag_id=tag.id))

    db.commit()
    db.refresh(p)
    return project_to_dict(p)


@router.delete("/{project_id}")
def delete_project(project_id: str, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(p)
    db.commit()
    return {"ok": True}
