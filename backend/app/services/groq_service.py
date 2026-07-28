import json
import logging

from groq import Groq
from pydantic import ValidationError

from app.config import settings
from app.schemas import ScreeningResult

logger = logging.getLogger(__name__)

client = Groq(api_key=settings.groq_api_key)

# Groq's OpenAI-compatible chat API supports response_format={"type": "json_object"},
# which guarantees syntactically valid JSON back — but unlike Gemini's response_schema,
# it doesn't enforce *which* keys come back. So the exact shape is spelled out in the
# system prompt, and the result is still validated against our own Pydantic model
# before anything downstream trusts it.
_SYSTEM_INSTRUCTION = """\
You are an experienced technical recruiter screening a candidate's resume \
against a job description. Be specific and evidence-based: only list a \
skill as "matched" if the resume text actually supports it, and quote the \
exact short phrase from the resume that proves it — do not paraphrase or \
summarize the evidence, quote it directly. Only list a skill as "missing" \
if the job description asks for it and the resume gives no evidence of it. \
Do not invent skills that appear in neither document. Keep reasoning \
concise and grounded in the actual text provided.

Respond with ONLY a JSON object, no other text, matching exactly this shape:
{
  "match_score": <integer 0-100>,
  "matched_skills": [{"skill": "<string>", "evidence": "<short exact quote from the resume>"}, ...],
  "missing_skills": [<string>, ...],
  "reasoning": "<2-3 sentence string>",
  "recommendation": "<1 sentence string>"
}\
"""

MODEL_NAME = "llama-3.3-70b-versatile"


class ScreeningGenerationError(Exception):
    """Raised when Groq can't produce a usable, schema-valid result after retries."""


def _build_prompt(resume_text: str, jd_text: str) -> str:
    return (
        f"JOB DESCRIPTION:\n{jd_text}\n\n"
        f"CANDIDATE RESUME:\n{resume_text}\n\n"
        "Score this candidate's fit for the role from 0-100, then list the "
        "skills from the job description the resume clearly matches, the "
        "skills the job description asks for that the resume doesn't show, "
        "a short reasoning paragraph, and a one-line recommendation."
    )


def screen_resume(resume_text: str, jd_text: str, max_attempts: int = 2) -> ScreeningResult:
    """
    Calls Groq in JSON mode and validates the result against our own
    Pydantic model before it's trusted anywhere else in the app.

    Retries once on a malformed/invalid response — LLM structured-output
    failures are rare but not zero, and a single retry is cheap insurance
    against a flaky first call failing the whole request.
    """
    prompt = _build_prompt(resume_text, jd_text)
    last_error: Exception | None = None

    for attempt in range(1, max_attempts + 1):
        try:
            response = client.chat.completions.create(
                model=MODEL_NAME,
                messages=[
                    {"role": "system", "content": _SYSTEM_INSTRUCTION},
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.2,
            )
            raw = response.choices[0].message.content
            data = json.loads(raw)
            return ScreeningResult.model_validate(data)
        except (json.JSONDecodeError, ValidationError) as exc:
            last_error = exc
            logger.warning("Groq response failed validation (attempt %d/%d): %s", attempt, max_attempts, exc)
        except Exception as exc:  # network/auth/rate-limit errors from the SDK
            last_error = exc
            logger.error("Groq call failed (attempt %d/%d): %s", attempt, max_attempts, exc)

    raise ScreeningGenerationError(
        f"Could not generate a valid screening result after {max_attempts} attempt(s): {last_error}"
    )
