import io

import pdfplumber
from fastapi import HTTPException


class ResumeParseError(Exception):
    pass


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """
    Pulls all text out of a resume PDF.

    We keep this as a plain function (not a class) because it has no state —
    a class here would just be ceremony. Raises ResumeParseError on anything
    unreadable so the router can turn it into a clean 400, instead of a
    500 with a pdfplumber traceback leaking to the client.
    """
    if not file_bytes:
        raise ResumeParseError("The uploaded file is empty.")

    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            pages_text = [page.extract_text() or "" for page in pdf.pages]
    except Exception as exc:  # pdfplumber can raise several underlying pdfminer errors
        raise ResumeParseError(f"Could not read this PDF: {exc}") from exc

    text = "\n".join(pages_text).strip()

    if not text:
        raise ResumeParseError(
            "No extractable text found in this PDF. It may be a scanned "
            "image without a text layer — try a text-based export instead."
        )

    # The LLM can handle a large context window, but there's no reason to ship a
    # 40-page resume; cap it so cost/latency stay predictable.
    max_chars = 15_000
    return text[:max_chars]


def extract_text_or_400(file_bytes: bytes) -> str:
    """Thin adapter for routers that want an HTTPException instead of a domain error."""
    try:
        return extract_text_from_pdf(file_bytes)
    except ResumeParseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
