import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from app.routers import auth, screenings

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="AI Resume Screener API",
    description="Upload a resume + job description, get an AI-generated fit score with reasoning.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(screenings.router)


@app.on_event("startup")
def on_startup():
    # For a project this size, create_all is the right call — Alembic
    # migrations would be over-engineering for a single table with no
    # schema history to manage yet. Worth naming that trade-off if asked.
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health():
    return {"status": "ok"}
