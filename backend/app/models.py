import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    """
    A recruiter account. Deliberately minimal — email, hashed password,
    display name. No roles/orgs/teams yet; see PROJECT_REPORT.md for what
    a real multi-recruiter org model would add on top of this.
    """

    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    screenings: Mapped[list["Screening"]] = relationship(back_populates="recruiter")


class Screening(Base):
    """
    One row per resume x job-description screening, owned by the recruiter
    who ran it. matched_skills / missing_skills are stored as JSON arrays
    rather than a separate skills table — screenings are read far more
    often than skills are queried across rows, so normalizing them would
    add joins with no real benefit at this scale. Worth being able to
    explain that trade-off.
    """

    __tablename__ = "screenings"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    recruiter_id: Mapped[str] = mapped_column(String, ForeignKey("users.id"), nullable=False, index=True)
    recruiter: Mapped["User"] = relationship(back_populates="screenings")

    resume_filename: Mapped[str] = mapped_column(String, nullable=False)
    job_title: Mapped[str] = mapped_column(String, nullable=True)
    jd_text: Mapped[str] = mapped_column(Text, nullable=False)

    match_score: Mapped[int] = mapped_column(Integer, nullable=False)
    matched_skills: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    missing_skills: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)

    # Independent of match_score above — structural parseability, not JD fit.
    # See app/services/ats_checker.py: heuristic, no LLM call involved.
    ats_score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    ats_checks: Mapped[list] = mapped_column(JSON, nullable=False, default=list)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    @property
    def recruiter_name(self) -> str:
        return self.recruiter.name
