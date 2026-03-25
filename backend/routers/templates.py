from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from database import get_db, Template

router = APIRouter()


class TemplateCreate(BaseModel):
    name:        str
    config_json: str   # JSON: subtitle style, title style, transition, audio defaults, etc.
    thumbnail:   Optional[str] = None


def template_to_dict(t: Template) -> dict:
    return {
        "id":          t.id,
        "name":        t.name,
        "config_json": t.config_json,
        "thumbnail":   t.thumbnail,
        "created_at":  t.created_at.isoformat(),
    }


@router.get("")
def list_templates(db: Session = Depends(get_db)):
    return [template_to_dict(t) for t in db.query(Template).order_by(Template.created_at.desc()).all()]


@router.post("")
def create_template(body: TemplateCreate, db: Session = Depends(get_db)):
    t = Template(name=body.name, config_json=body.config_json, thumbnail=body.thumbnail)
    db.add(t)
    db.commit()
    db.refresh(t)
    return template_to_dict(t)


@router.patch("/{template_id}")
def update_template(template_id: str, body: TemplateCreate, db: Session = Depends(get_db)):
    t = db.query(Template).filter(Template.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found")
    t.name        = body.name
    t.config_json = body.config_json
    if body.thumbnail:
        t.thumbnail = body.thumbnail
    db.commit()
    db.refresh(t)
    return template_to_dict(t)


@router.delete("/{template_id}")
def delete_template(template_id: str, db: Session = Depends(get_db)):
    t = db.query(Template).filter(Template.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found")
    db.delete(t)
    db.commit()
    return {"ok": True}
