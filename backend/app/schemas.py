from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    name: str = Field(..., min_length=1, max_length=100)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    name: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class MatchedSkill(BaseModel):
    """
    A matched skill plus the exact resume snippet that justifies it.
    This is what turns the match score from a black-box number into
    something a recruiter can actually audit — click the skill, see the
    evidence, decide for yourself whether you trust the AI's read on it.
    """

    skill: str = Field(..., min_length=1, max_length=60)
    evidence: str = Field(..., min_length=1, max_length=200, description="Short quote from the resume supporting this match")


class ScreeningResult(BaseModel):
    """
    The exact shape we require back from the LLM.
    Sent to the LLM as an explicit JSON shape in the prompt, then validated
    against this model — we never trust or regex-parse free-form text.
    """

    match_score: int = Field(..., ge=0, le=100, description="Overall fit score, 0-100")
    matched_skills: list[MatchedSkill] = Field(default_factory=list, max_length=15)
    missing_skills: list[str] = Field(default_factory=list, max_length=15)
    reasoning: str = Field(..., min_length=1, max_length=800)
    recommendation: str = Field(..., min_length=1, max_length=300)

    @field_validator("match_score")
    @classmethod
    def clamp_score(cls, v: int) -> int:
        # Belt-and-suspenders: the prompt asks for 0-100, but a
        # buggy/older model response shouldn't be able to crash the request.
        return max(0, min(100, v))


class ATSCheck(BaseModel):
    """One individual parseability check — independent of AI fit scoring."""

    name: str
    passed: bool
    detail: str


class ATSResult(BaseModel):
    """
    Structural parseability score: would a real ATS even read this resume
    correctly, regardless of how well it matches any particular JD? Pure
    heuristics over the PDF's text and layout — no LLM call involved, so
    it's a second, independent signal rather than a second opinion from the
    same model.
    """

    ats_score: int = Field(..., ge=0, le=100)
    checks: list[ATSCheck]


class ScreeningOut(ScreeningResult):
    id: str
    resume_filename: str
    job_title: str | None
    ats_score: int
    ats_checks: list[ATSCheck]
    recruiter_name: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ScreeningListItem(BaseModel):
    """Lighter payload for the history list — no need to ship full reasoning text twice."""

    id: str
    resume_filename: str
    job_title: str | None
    match_score: int
    ats_score: int
    recruiter_name: str
    created_at: datetime

    model_config = {"from_attributes": True}
