from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Screening, User
from app.schemas import ScreeningListItem, ScreeningOut
from app.services.ats_checker import analyze_resume
from app.services.groq_service import ScreeningGenerationError, screen_resume
from app.services.pdf_extractor import extract_text_or_400

router = APIRouter(prefix="/api", tags=["screenings"])

MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5MB — generous for a text resume, protects against abuse


@router.post("/screen", response_model=ScreeningOut, status_code=201)
async def create_screening(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
    job_title: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if resume.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Please upload a PDF resume.")

    if not job_description or not job_description.strip():
        raise HTTPException(status_code=400, detail="Job description cannot be empty.")

    file_bytes = await resume.read()
    if len(file_bytes) > MAX_RESUME_BYTES:
        raise HTTPException(status_code=400, detail="Resume file is too large (5MB limit).")

    resume_text = extract_text_or_400(file_bytes)

    try:
        result = screen_resume(resume_text, job_description)
    except ScreeningGenerationError as exc:
        # 502: the failure happened upstream (Groq), not in our own validation.
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    # Independent of the AI fit score above — pure heuristics, no LLM call.
    ats_result = analyze_resume(file_bytes, resume_text)

    screening = Screening(
        recruiter_id=current_user.id,
        resume_filename=resume.filename or "resume.pdf",
        job_title=job_title,
        jd_text=job_description,
        match_score=result.match_score,
        matched_skills=[skill.model_dump() for skill in result.matched_skills],
        missing_skills=result.missing_skills,
        reasoning=result.reasoning,
        recommendation=result.recommendation,
        ats_score=ats_result.ats_score,
        ats_checks=[check.model_dump() for check in ats_result.checks],
    )
    db.add(screening)
    db.commit()
    db.refresh(screening)

    return screening


@router.get("/screenings", response_model=list[ScreeningListItem])
def list_screenings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Scoped to the logged-in recruiter — this is the actual fix for the
    # "whose screening is this" problem: history is per-account, not global.
    screenings = (
        db.execute(
            select(Screening)
            .where(Screening.recruiter_id == current_user.id)
            .order_by(Screening.created_at.desc())
        )
        .scalars()
        .all()
    )
    return screenings


@router.get("/screenings/{screening_id}", response_model=ScreeningOut)
def get_screening(
    screening_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
):
    screening = db.get(Screening, screening_id)
    # Same 404 whether the screening doesn't exist or belongs to someone
    # else — a 403 here would confirm to a logged-in user that a given ID
    # exists, which is an unnecessary information leak.
    if screening is None or screening.recruiter_id != current_user.id:
        raise HTTPException(status_code=404, detail="Screening not found.")
    return screening
