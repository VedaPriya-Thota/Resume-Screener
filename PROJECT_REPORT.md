# Project Report — AI Resume Screener

**Candidate:** Veda Priya Thota
**Assignment:** Megaminds IT Services — Full-Stack AI Developer Take-Home (Option A)

## Problem Statement

Recruiters screening resumes against a job description need more than a
keyword match — they need a fast, explainable read on fit: what actually
overlaps, what's missing, and why. This project builds a small full-stack
tool that takes a resume (PDF) and a job description, and returns an
AI-generated, structured fit assessment — not a black-box score, but one
backed by a visible reasoning trail and a persisted record for later review.

It also deliberately goes beyond a single AI-generated number in two ways:
every matched skill is linked to the exact resume text that justifies it,
and a second, independent ATS parseability score (rule-based, not AI)
checks whether the resume would even be read correctly by a real ATS in
the first place — a different question from "does this candidate fit,"
and one most resume-screening tools don't separate out.

## Tech Stack & Architecture

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: FastAPI (Python)
- **AI**: Groq API (`llama-3.3-70b-versatile`), JSON mode with an explicit
  schema in the system prompt
- **Database**: PostgreSQL via SQLAlchemy

```
React SPA  --(multipart POST /api/screen)-->  FastAPI
                                                  |
                                    pdfplumber extracts resume text
                                                  |
                              Groq call, JSON mode + explicit schema in prompt
                                                  |
                                Pydantic validates the JSON before trusting it
                                                  |
                                        Row written to PostgreSQL
                                                  |
                                    JSON response --> React results view
```

History (`GET /api/screenings`) reads the same table, letting a recruiter
revisit past screenings instead of losing the result after one view.

## Key Decisions

1. **Real per-recruiter authentication, not just a UI concept.** Signup and
   login with bcrypt-hashed passwords and JWTs, and every screening is
   tied to a `recruiter_id`. This wasn't in the original brief, but a
   shared, unauthenticated history has an obvious real-world failure mode:
   if multiple recruiters used the same deployment, everyone's screenings
   would be mixed together with no way to tell whose was whose. Ownership
   is enforced at the query level (`WHERE recruiter_id = current_user.id`),
   not just hidden in the UI — fetching another recruiter's screening by
   ID returns a 404, not a 403, so a guessed or leaked ID can't even
   confirm that a screening exists. Verified directly against the running
   server, not just a unit test: created two real accounts, confirmed each
   only sees their own history, and confirmed cross-account access is
   blocked.
2. **Evidence-linked matched skills, not just a skill list.** Each matched
   skill comes back paired with the exact resume phrase that justifies it,
   enforced by the same JSON-in-prompt + Pydantic validation described
   below. This was the single highest-value addition beyond the base spec:
   it converts the score from something a recruiter has to trust blindly
   into something they can audit in one click.
2. **A second, independent ATS parseability score.** Deliberately kept
   separate from the AI fit score and computed with plain heuristics (page
   count, detectable contact info, standard section headers, single- vs
   multi-column layout, content length) rather than another LLM call —
   answers a genuinely different question ("would this resume even parse
   correctly") at effectively zero extra cost or latency. This check went
   through two rounds of bug-fixing during development, both worth
   mentioning: an early phone-number regex assumed a US-style 3-3-4 digit
   grouping and silently failed on an Indian 5-5 format number, fixed by
   checking digit count in a locale-flexible way instead of hardcoding a
   grouping pattern. Then, during a deliberate pre-push audit (writing unit
   tests against realistic resume phrases rather than trusting the code
   because it looked reasonable), I found that the loosened digit-count
   check had a false-positive problem: a plain employment date range like
   "2021 - 2024" has 8 digits, which fell inside the original 7-15 digit
   window and got counted as a phone number — meaning nearly every real
   resume would pass the contact-info check even with zero actual phone
   number, since date ranges are in almost every resume's Experience
   section. Fixed by raising the floor to 10 digits (the shortest
   realistic mobile number length across locales), then verified against a
   table of 10 realistic resume phrases including date ranges, GPAs, and
   roll numbers to confirm no more false positives before shipping.
3. **Groq instead of OpenAI/Gemini.** The brief lists OpenAI or Gemini as
   the expected AI provider; I used Groq instead — it's still a standard
   LLM chat-completions API (OpenAI-compatible), just backed by faster
   inference on open-weight models, and it kept the integration reliable
   during development. Swapping providers only touched one file
   (`groq_service.py`), which is itself a small proof that the AI layer is
   properly isolated behind a single `screen_resume()` function.
4. **JSON mode + explicit schema in the prompt, validated twice.** Groq's
   `response_format={"type": "json_object"}` guarantees syntactically valid
   JSON but — unlike Gemini's `response_schema` — doesn't guarantee which
   keys come back. So the exact shape is spelled out in the system prompt,
   and the result is validated again against a Pydantic model before it
   touches the database or the API response. This was the highest-leverage
   decision in the project: it's the difference between an AI feature
   that's reliable enough to build a product around and one that
   occasionally breaks the UI with malformed text. I tested this directly —
   feeding the pipeline a response missing required fields correctly raises
   a caught error instead of crashing downstream.
5. **One denormalized `screenings` table**, not a normalized skills schema.
   Screenings are read far more often than skills are queried across rows
   at this scale, so a join-heavy design would add complexity without a
   real benefit yet. Worth revisiting if the product grew to support
   cross-candidate skill analytics.
6. **Domain errors separated from HTTP errors.** PDF parsing raises a plain
   `ResumeParseError`; the router is what turns it into an HTTP 400. This
   keeps the parsing/AI logic testable and reusable outside of a request
   context.
7. **One retry on LLM validation failure**, not silent failure or an
   infinite loop — cheap insurance against a flaky first response, capped
   so a bad key or outage fails fast with a clear 502 instead of hanging.

## Challenges Faced

- Deciding how much of the PDF to send to the LLM — capped resume text at
  15,000 characters to keep latency and cost predictable without losing
  real content (resumes rarely need more).
- Making failure states legible instead of generic: a scanned PDF with no
  text layer, an empty job description, and a malformed LLM response all
  needed to fail with a message someone could actually act on, not a raw
  stack trace.

## What I'd Improve With More Time

- Batch screening: upload multiple resumes against one JD at once, ranked.
- Streaming the Groq response so the UI can show reasoning as it
  generates, instead of waiting for the full structured result.
- A blind/bias-reduction mode: redact name, photo, and university before
  the resume text reaches the LLM, for a first-pass screen less
  susceptible to affinity bias.
- Password reset flow, and org/team accounts so a hiring team can share
  screenings with each other rather than each recruiter's history being
  fully siloed.
- Historical benchmarking: show a candidate's score as a percentile against
  everyone previously screened for the same JD, not just in isolation.
- A second LLM pass that also scores culture/seniority fit, not just
  keyword-level skill overlap.

## Time Spent

_[Fill in honestly once you're done — the brief explicitly says this won't
be judged.]_
