from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db, Tag, ProjectTag

router = APIRouter()


@router.get("/popular")
def popular_tags(limit: int = 50, db: Session = Depends(get_db)):
    """Return tags sorted by how many projects use them."""
    rows = (
        db.query(Tag.name, func.count(ProjectTag.project_id).label("count"))
        .join(ProjectTag, Tag.id == ProjectTag.tag_id)
        .group_by(Tag.id)
        .order_by(func.count(ProjectTag.project_id).desc())
        .limit(limit)
        .all()
    )
    return [{"name": row.name, "count": row.count} for row in rows]


@router.get("/suggestions")
def tag_suggestions(q: str = "", db: Session = Depends(get_db)):
    """Return tags that match a prefix, for autocomplete."""
    query = db.query(Tag.name)
    if q:
        query = query.filter(Tag.name.startswith(q.lower()))
    tags = query.order_by(Tag.name).limit(20).all()
    return [t.name for t in tags]
