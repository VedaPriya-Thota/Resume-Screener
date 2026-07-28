import io
import re

import pdfplumber

from app.schemas import ATSCheck, ATSResult

_EMAIL_RE = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
# Phone numbers vary a lot by locale (US 3-3-4, Indian 5-5, etc.), so instead
# of hardcoding a grouping pattern, find digit-ish runs and check the digit
# count falls in a plausible phone-number range. Minimum is 10 (not 7) —
# a lower floor was catching common "2021 - 2024" date ranges (8 digits) as
# false-positive phone numbers, since nearly every resume has an employment
# or education date range. 10 is the shortest realistic mobile number length
# (US, India, and most other locales) and reliably excludes year ranges.
_PHONE_CANDIDATE_RE = re.compile(r"\+?[\d][\d\s\-().]{6,}\d")

_SECTION_KEYWORDS = [
    "experience", "education", "skills", "projects",
    "summary", "objective", "certifications", "work history",
]


def analyze_resume(file_bytes: bytes, resume_text: str) -> ATSResult:
    """
    Structural parseability checks, deliberately separate from the AI fit
    score above. This answers a different question: "would a real ATS even
    read this resume correctly" rather than "does this candidate fit this
    role." Everything here is a heuristic over text/layout, not a model
    call — cheap, deterministic, and explainable in one line each.
    """
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        page_count = len(pdf.pages)
        first_page_words = pdf.pages[0].extract_words() if pdf.pages else []

    checks: list[ATSCheck] = []

    # 1. Page length — most ATS platforms parse 1-2 page resumes most reliably.
    checks.append(ATSCheck(
        name="Page length",
        passed=page_count <= 2,
        detail=(
            f"{page_count} page(s) — within the 1-2 page range most ATS platforms parse reliably."
            if page_count <= 2
            else f"{page_count} pages — resumes beyond 2 pages risk truncation on some ATS platforms."
        ),
    ))

    # 2. Contact info detectable in the extracted text layer.
    has_email = bool(_EMAIL_RE.search(resume_text))
    has_phone = _looks_like_phone_present(resume_text)
    checks.append(ATSCheck(
        name="Contact info detectable",
        passed=has_email and has_phone,
        detail=(
            "Email and phone number both found in the extracted text."
            if has_email and has_phone
            else "Could not reliably detect an email and/or phone number in the extracted text — "
                 "often means it's inside a header, footer, or image, which many ATS parsers skip."
        ),
    ))

    # 3. Standard section headers present (helps ATS bucket content correctly).
    lower_text = resume_text.lower()
    found_sections = [kw for kw in _SECTION_KEYWORDS if kw in lower_text]
    checks.append(ATSCheck(
        name="Standard section headers",
        passed=len(found_sections) >= 3,
        detail=f"Found {len(found_sections)} standard section header(s)"
        + (f": {', '.join(found_sections)}." if found_sections else "."),
    ))

    # 4. Single-column layout — multi-column resumes often get read
    # left-to-right across columns by simpler ATS parsers, scrambling order.
    is_multi_column = _looks_multi_column(first_page_words)
    checks.append(ATSCheck(
        name="Single-column layout",
        passed=not is_multi_column,
        detail=(
            "No multi-column layout detected on the first page."
            if not is_multi_column
            else "Possible multi-column layout detected — some ATS parsers read left-to-right "
                 "across columns and can scramble text order."
        ),
    ))

    # 5. Content length sanity check.
    word_count = len(resume_text.split())
    reasonable_length = 150 <= word_count <= 1200
    checks.append(ATSCheck(
        name="Content length",
        passed=reasonable_length,
        detail=f"{word_count} words extracted."
        + ("" if reasonable_length else " Unusually short or long for a resume — may indicate parsing loss or excessive length."),
    ))

    passed_count = sum(1 for c in checks if c.passed)
    ats_score = round((passed_count / len(checks)) * 100)

    return ATSResult(ats_score=ats_score, checks=checks)


def _looks_like_phone_present(text: str) -> bool:
    """Locale-flexible phone check: any digit-ish run with a plausible phone-number digit count."""
    for candidate in _PHONE_CANDIDATE_RE.findall(text):
        digit_count = sum(ch.isdigit() for ch in candidate)
        if 10 <= digit_count <= 15:
            return True
    return False


def _looks_multi_column(words: list[dict]) -> bool:
    """
    Crude but effective heuristic: if word start-x positions cluster into
    two distinct groups with a wide gap between them, the page is probably
    laid out in columns rather than a single flowing block of text.
    Documented as a heuristic, not a guarantee — real layout analysis would
    need a much more thorough clustering pass.
    """
    if len(words) < 20:
        return False

    x_positions = sorted(w["x0"] for w in words)
    mid = len(x_positions) // 2
    gap = x_positions[mid] - x_positions[mid - 1]
    page_width_estimate = (x_positions[-1] - x_positions[0]) or 1

    return gap > page_width_estimate * 0.15
