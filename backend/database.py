from sqlalchemy import create_engine, Column, String, Integer, Float, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import uuid

DATABASE_URL = "sqlite:///./shorts_generator.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ── Models ────────────────────────────────────────────────────────────────────

class Project(Base):
    __tablename__ = "projects"

    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name        = Column(String, nullable=False)
    orientation = Column(String, default="vertical")   # vertical | horizontal
    spec_json   = Column(Text, default="{}")            # full editor state as JSON
    thumbnail   = Column(String, nullable=True)         # path to first image
    template_id = Column(String, ForeignKey("templates.id"), nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    tags        = relationship("ProjectTag", back_populates="project", cascade="all, delete-orphan")
    export_jobs = relationship("ExportJob", back_populates="project", cascade="all, delete-orphan")


class Tag(Base):
    __tablename__ = "tags"

    id   = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, unique=True, nullable=False)   # lowercase, hyphenated

    projects = relationship("ProjectTag", back_populates="tag")


class ProjectTag(Base):
    __tablename__ = "project_tags"

    project_id = Column(String, ForeignKey("projects.id"), primary_key=True)
    tag_id     = Column(String, ForeignKey("tags.id"),     primary_key=True)

    project = relationship("Project", back_populates="tags")
    tag     = relationship("Tag",     back_populates="projects")


class Template(Base):
    __tablename__ = "templates"

    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name        = Column(String, nullable=False)
    config_json = Column(Text, default="{}")   # subtitle style, title style, transitions, etc.
    thumbnail   = Column(String, nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)


class ExportJob(Base):
    __tablename__ = "export_jobs"

    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id  = Column(String, ForeignKey("projects.id"), nullable=False)
    status      = Column(String, default="pending")   # pending | processing | done | failed
    progress    = Column(Integer, default=0)          # 0-100
    output_path = Column(String, nullable=True)
    error       = Column(Text, nullable=True)
    created_at  = Column(DateTime, default=datetime.utcnow)
    updated_at  = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project = relationship("Project", back_populates="export_jobs")


def init_db():
    Base.metadata.create_all(bind=engine)
