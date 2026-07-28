# AI Resume Screener

An AI-assisted resume screening platform for recruiters — upload a candidate's
resume and a job description, and get back a structured, evidence-backed fit
score alongside an independent ATS parseability check. Built as a take-home
assignment for Megaminds IT Services (Full-Stack AI Developer, Option A), and
maintained as a portfolio-grade project beyond the original brief.

> **Live Demo:** [Google Drive Demo Video](https://drive.google.com/file/d/1nBWa7MU9xHUB31CmpEjuadBIlyLm-yur/view?usp=sharing)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Database Overview](#database-overview)
- [API Overview](#api-overview)
- [Validation & Error Handling](#validation--error-handling)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Design Decisions](#design-decisions)
- [Scalability Considerations](#scalability-considerations)
- [Future Improvements](#future-improvements)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

Most resume-screening tools stop at "upload a resume, get a number." That
number is usually a black box, and it's rarely the only thing a recruiter
actually needs to know — whether the *file itself* is even readable by a
real Applicant Tracking System is a separate, equally practical question
that most tools don't answer at all.

This project treats both as first-class, independently computed signals,
and treats the screening history itself as something that belongs to the
recruiter who ran it — not a shared, anonymous log.

## Features

| Feature | Description |
|---|---|
| **AI fit scoring** | Upload a resume (PDF) + job description, get a 0–100 fit score with structured reasoning and a recommendation. |
| **Evidence-linked matches** | Every matched skill is paired with the exact resume phrase that justifies it — auditable, not a black box. |
| **Independent ATS parseability score** | A second, rule-based score (no LLM call) checking page length, contact-info detectability, section headers, column layout, and content length. |
| **Per-recruiter accounts** | Real signup/login with hashed passwords and JWTs. Screening history is private per account, enforced at the database query level. |
| **Screening history & dashboard** | Every screening is persisted; a dashboard view surfaces aggregate stats (average fit, average ATS score, strong-fit count) across a recruiter's own history. |
| **Structured, validated AI output** | The LLM is required to return a fixed JSON shape, which is then re-validated against a Pydantic schema before it's trusted anywhere in the app. |

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 19 + Vite + Tailwind CSS | Fast dev loop, utility-first styling for a custom design system rather than a default component-library look. |
| Backend | FastAPI (Python) | Async-capable, typed, automatic OpenAPI docs, first-class Pydantic integration. |
| AI | Groq API (`llama-3.3-70b-versatile`) | OpenAI-compatible chat completions API; fast inference, JSON mode for structured output. |
| Database | PostgreSQL via SQLAlchemy ORM | Relational integrity for recruiter ↔ screening ownership; JSON columns for flexible nested AI output. |
| Auth | bcrypt + PyJWT | Industry-standard password hashing and stateless session tokens, no external auth provider dependency. |
| PDF parsing | pdfplumber | Text extraction and word-level layout data (used for the ATS multi-column heuristic). |

## Architecture Overview

```
┌──────────────┐        multipart POST /api/screen        ┌──────────────┐
│   React SPA   │ ────────────────────────────────────────▶│   FastAPI    │
│ (Vite + TW)   │◀──────────────────────────────────────── │              │
└──────────────┘         JSON response (fit + ATS)         └──────┬───────┘
                                                                    │
                          ┌─────────────────────────────────────────┼─────────────────────────────┐
                          │                                         │                             │
                          ▼                                         ▼                             ▼
                 pdfplumber extracts                     Groq (JSON mode) generates       ats_checker.py runs
                    resume text                          match_score + evidence-linked     rule-based structural
                                                           skills, validated via Pydantic    checks — no LLM call
                          │                                         │                             │
                          └─────────────────────────────────────────┼─────────────────────────────┘
                                                                    ▼
                                                          PostgreSQL (screenings,
                                                           scoped to recruiter_id)
```

Every screening request touches three independent concerns — text
extraction, AI-generated fit, and rule-based parseability — that are kept
as separate, individually testable functions rather than one large handler.

## Project Structure

```
megaminds-resume-screener/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app: CORS, router wiring, startup table creation
│   │   ├── config.py            # Typed settings loaded from environment (.env)
│   │   ├── database.py          # SQLAlchemy engine/session setup
│   │   ├── models.py            # ORM models: User, Screening
│   │   ├── schemas.py           # Pydantic request/response contracts
│   │   ├── auth.py              # Password hashing + JWT create/decode
│   │   ├── deps.py              # get_current_user — the auth dependency protecting routes
│   │   ├── routers/
│   │   │   ├── auth.py          # POST /signup, /login, GET /me
│   │   │   └── screenings.py    # POST /screen, GET /screenings, GET /screenings/{id}
│   │   └── services/
│   │       ├── pdf_extractor.py # Resume PDF → plain text
│   │       ├── groq_service.py  # LLM call, JSON mode, Pydantic validation, retry
│   │       └── ats_checker.py   # Rule-based parseability scoring (no LLM)
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                    # Top-level view routing + session bootstrapping
│   │   ├── api/client.js              # All fetch calls + token storage, in one place
│   │   └── components/
│   │       ├── AuthScreen.jsx         # Login / signup
│   │       ├── Sidebar.jsx            # Persistent nav + logged-in user + logout
│   │       ├── Dashboard.jsx          # Aggregate stats + recent screenings
│   │       ├── ScreenForm.jsx         # Resume upload + JD input
│   │       ├── ResultCard.jsx         # Fit score, evidence-linked skills, reasoning
│   │       ├── ScoreDial.jsx          # Signature analog fit-score gauge
│   │       ├── ATSPanel.jsx           # Independent ATS parseability breakdown
│   │       └── HistoryList.jsx        # Past screenings table
│   └── .env.example
│
├── PROJECT_REPORT.md            # Problem statement, key decisions, challenges faced
└── README.md
```

**Responsibility boundaries, in one line each:**

- `services/` never talks HTTP — each function takes plain data in, returns
  plain data or raises a domain-specific exception. Routers are the only
  layer that knows about `HTTPException` status codes.
- `deps.py` is the single place that decides who's logged in; every
  protected route depends on it rather than re-implementing auth checks.
- `api/client.js` is the only file in the frontend that knows the API's
  base URL or attaches auth headers — components never call `fetch` directly.

## Database Overview

Two tables, one relationship:

```
users                          screenings
─────                          ──────────
id (PK, uuid)          ┌──────▶ id (PK, uuid)
email (unique)         │        recruiter_id (FK → users.id)
hashed_password        │        resume_filename
name                    │        job_title
created_at              │        jd_text
                         │        match_score
                         │        matched_skills   (JSON: [{skill, evidence}])
                         │        missing_skills    (JSON: [string])
                         │        reasoning
                         │        recommendation
                         │        ats_score
                         │        ats_checks        (JSON: [{name, passed, detail}])
                         └──────  created_at
```

`matched_skills`, `missing_skills`, and `ats_checks` are stored as JSON
columns rather than normalized into separate tables. Screenings are read
far more often than any individual skill is queried across rows at this
scale, so the extra joins a fully normalized schema would require aren't
justified yet — see [Design Decisions](#design-decisions).

## API Overview

All endpoints are prefixed with `/api`, except the health check. All routes
except `/auth/signup`, `/auth/login`, and `/health` require:

```
Authorization: Bearer <access_token>
```

### `POST /api/auth/signup`

Creates a recruiter account.

**Request body**

```json
{ "email": "jane@company.com", "password": "at-least-8-chars", "name": "Jane Doe" }
```

**Success — `201 Created`**

```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer",
  "user": { "id": "uuid", "email": "jane@company.com", "name": "Jane Doe", "created_at": "..." }
}
```

**Errors**

| Status | Cause |
|---|---|
| `409` | An account with this email already exists |
| `422` | Validation failure (invalid email, password under 8 chars, etc.) |

---

### `POST /api/auth/login`

**Request body**

```json
{ "email": "jane@company.com", "password": "at-least-8-chars" }
```

**Success — `200 OK`** — same shape as signup.

**Errors**

| Status | Cause |
|---|---|
| `401` | Incorrect email or password (deliberately identical message for both, to avoid leaking which emails have accounts) |

---

### `GET /api/auth/me`

Returns the currently authenticated user.

**Success — `200 OK`**

```json
{ "id": "uuid", "email": "jane@company.com", "name": "Jane Doe", "created_at": "..." }
```

**Errors**

| Status | Cause |
|---|---|
| `401` | Missing, invalid, or expired token |

---

### `POST /api/screen`

Runs a screening. `multipart/form-data`.

**Request fields**

| Field | Type | Required | Notes |
|---|---|---|---|
| `resume` | file (PDF) | Yes | Max 5MB |
| `job_description` | string | Yes | Full JD text |
| `job_title` | string | No | Display label only |

**Success — `201 Created`**

```json
{
  "id": "uuid",
  "resume_filename": "resume.pdf",
  "job_title": "Full-Stack AI Developer",
  "match_score": 88,
  "matched_skills": [{ "skill": "Python", "evidence": "Skills: Python, FastAPI, React" }],
  "missing_skills": ["Docker"],
  "reasoning": "...",
  "recommendation": "...",
  "ats_score": 80,
  "ats_checks": [{ "name": "Page length", "passed": true, "detail": "1 page(s) — within the 1-2 page range..." }],
  "recruiter_name": "Jane Doe",
  "created_at": "..."
}
```

**Errors**

| Status | Cause |
|---|---|
| `400` | Non-PDF file, empty job description, file over 5MB, or an unreadable/image-only PDF |
| `401` | Missing or invalid auth token |
| `502` | The AI call failed validation after retrying (upstream Groq issue) |

---

### `GET /api/screenings`

Lists the authenticated recruiter's own screenings, most recent first.

**Success — `200 OK`** — array of:

```json
{ "id": "uuid", "resume_filename": "...", "job_title": "...", "match_score": 88, "ats_score": 80, "recruiter_name": "Jane Doe", "created_at": "..." }
```

---

### `GET /api/screenings/{id}`

Fetches one full screening result.

**Success — `200 OK`** — same shape as the `POST /api/screen` response.

**Errors**

| Status | Cause |
|---|---|
| `404` | Screening doesn't exist **or** belongs to a different recruiter — identical response either way, so a guessed/leaked ID can't be used to confirm a screening exists |

---

### `GET /health`

**Success — `200 OK`** — `{ "status": "ok" }`. No auth required; used for deployment health checks.

## Validation & Error Handling

- **Every request body is validated by Pydantic** before it reaches business
  logic — malformed input never gets past the router layer.
- **AI output is validated twice**: Groq's JSON mode guarantees syntactically
  valid JSON, not which keys come back, so the response is re-validated
  against the same `ScreeningResult` Pydantic model used to prompt it. A
  single retry covers transient malformed responses; a second failure
  raises a clean `502` rather than crashing or silently storing bad data.
- **Domain errors are kept separate from HTTP errors.** Services like
  `pdf_extractor.py` raise plain Python exceptions (`ResumeParseError`);
  only the router layer translates those into `HTTPException` status codes.
  This keeps the extraction/AI logic testable without spinning up FastAPI.
- **Ownership is enforced in the query, not the response.** Screenings are
  fetched with a `WHERE recruiter_id = current_user.id` filter — a
  cross-account request returns `404`, never a `200` with someone else's
  data.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Example | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://user:pass@host:5432/dbname` | PostgreSQL connection string. Works with local Postgres, Neon, Supabase, or Render Postgres. |
| `GROQ_API_KEY` | `gsk_...` | Free key from [console.groq.com/keys](https://console.groq.com/keys). Powers the AI fit-scoring call. |
| `JWT_SECRET_KEY` | `a-long-random-hex-string` | Signs and verifies login tokens. Generate with `python -c "import secrets; print(secrets.token_hex(32))"`. |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated list of origins allowed to call the API. |

### Frontend (`frontend/.env`)

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Base URL the frontend calls for all API requests. |

> **Note:** Never commit real `.env` files. `.env.example` files in both
> `backend/` and `frontend/` document the required shape with placeholder
> values.

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- A PostgreSQL database — local, or a free hosted instance (Neon, Supabase, Render)
- A free [Groq API key](https://console.groq.com/keys)

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd megaminds-resume-screener
```

### 2. Backend setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt

cp .env.example .env
# edit .env: set DATABASE_URL, GROQ_API_KEY, JWT_SECRET_KEY
```

If using local Postgres, make sure the database exists first:

```bash
createdb resume_screener
```

Start the API:

```bash
uvicorn app.main:app --reload --port 8000
```

Tables are created automatically on first startup. Interactive API docs are
available at `http://localhost:8000/docs`.

### 3. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env               # defaults to http://localhost:8000
npm run dev
```

### 4. Access the application

Open `http://localhost:5173`, sign up for an account, and run your first
screening.

### Building for production

```bash
cd frontend
npm run build      # outputs static assets to frontend/dist
```

The backend requires no build step — deploy `backend/` directly (see below).

### Deployment

| Component | Suggested platform | Notes |
|---|---|---|
| Frontend | Vercel | Root directory: `frontend` |
| Backend | Render | Root directory: `backend`; start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Database | Render PostgreSQL or Neon | Free tier is sufficient for evaluation |

Set all backend environment variables on the hosting platform's dashboard,
and set `VITE_API_BASE_URL` on the frontend to the deployed backend's URL.

## Design Decisions

**Why FastAPI + a service layer, not a monolithic router.** Each router
function stays thin — parse the request, call a service function, translate
the result into a response. All actual logic (PDF parsing, the AI call,
ATS scoring, auth) lives in plain, framework-agnostic functions under
`services/` and `auth.py`. This makes the core logic unit-testable without
spinning up an HTTP server, and makes it obvious where to look when
extending any single concern.

**Why JSON columns instead of a fully normalized schema.** `matched_skills`,
`missing_skills`, and `ats_checks` are nested, per-screening structures that
are always read as a whole (never queried by individual skill across rows
in the current product). Normalizing them into separate tables would add
joins on every read for a benefit the product doesn't need yet — a
deliberate scope decision, not an oversight. See
[Scalability Considerations](#scalability-considerations) for when that
would change.

**Why real authentication, when it wasn't in the original brief.** An
anonymous, shared screening history has an obvious real-world failure mode:
multiple recruiters using the same deployment would see each other's
screenings with no way to tell whose was whose. Ownership is enforced at
the database query level (`WHERE recruiter_id = current_user.id`), not
just hidden in the UI, and a cross-account fetch returns `404` rather than
`403` — a stolen or guessed screening ID can't even confirm a screening
exists.

**Why two independent scores instead of one.** JD fit (does this candidate
match this role) and ATS parseability (would a real ATS even read this
file) are genuinely different questions with different failure modes. The
ATS score is deliberately rule-based, not a second LLM call — it costs
effectively nothing extra and doesn't depend on the AI provider being
available.

**Why the LLM response is validated, not trusted.** Groq's JSON mode
guarantees syntax, not schema. The same Pydantic model used to describe the
expected shape to the model in the prompt is used again to validate the
actual response before it's stored or returned — an LLM integration is
only as reliable as its weakest trust boundary, and that boundary is the
moment the response comes back.

## Scalability Considerations

The current design intentionally optimizes for correctness and clarity at
take-home scale. A production version serving real hiring teams would
likely evolve in these directions:

- **Normalize `matched_skills` into its own table** once cross-screening
  skill analytics (e.g. "which skills are most commonly missing across all
  candidates for this role") become a real product need.
- **Background job queue** (e.g. Celery/RQ or a managed queue) for the
  Groq call, so a slow or rate-limited AI response doesn't hold an HTTP
  request open — especially relevant once batch screening (see below) is
  added.
- **Organization/team accounts** on top of the current per-user model, so
  a hiring team can share screenings with each other rather than every
  recruiter's history being fully siloed.
- **Rate limiting per account** on `/api/screen`, both to control AI API
  cost and to prevent abuse.
- **Read replicas / connection pooling** (e.g. PgBouncer) once concurrent
  request volume grows past what a single Postgres instance comfortably
  serves.

## Future Improvements

- Batch screening — multiple resumes against one JD at once, ranked.
- Streaming the Groq response so the UI shows reasoning as it generates.
- A blind/bias-reduction mode that redacts name, photo, and university
  before the resume reaches the LLM.
- Password reset flow and organization/team accounts.
- Historical benchmarking — a candidate's score shown as a percentile
  against everyone previously screened for the same JD.

## Troubleshooting

<details>
<summary><strong>Backend fails to start with a database connection error</strong></summary>

Confirm `DATABASE_URL` in `backend/.env` is correct and the target database
exists. For a hosted provider like Neon, make sure `?sslmode=require` is
included in the connection string.
</details>

<details>
<summary><strong>Frontend requests fail with a CORS error</strong></summary>

Add your frontend's URL to `CORS_ORIGINS` in `backend/.env` (comma-separated
if you need more than one), and restart the backend.
</details>

<details>
<summary><strong>401 errors immediately after logging in</strong></summary>

Confirm `JWT_SECRET_KEY` is set and hasn't changed between when the token
was issued and now — changing the secret invalidates all existing tokens.
</details>

<details>
<summary><strong>Groq client fails with <code>TypeError: Client.__init__() got an unexpected keyword argument 'proxies'</code></strong></summary>

This is a known incompatibility between `groq==0.11.0` and `httpx>=0.28`.
`requirements.txt` pins `httpx==0.27.2` to prevent it — if you still hit
this, run `pip install -r requirements.txt` again to make sure the pin
took effect, or manually run `pip install httpx==0.27.2`.
</details>

<details>
<summary><strong>Windows: <code>venv</code> installs packages but they're not found when running the app</strong></summary>

This happens with the Microsoft Store build of Python, which ships an App
Execution Alias that can silently intercept `python`/`pip` calls even
inside an activated venv. Disable it under **Settings → Apps → Advanced
app settings → App execution aliases** (turn off both `python.exe` and
`python3.exe`), then recreate the venv.
</details>

## License

This project was built as a take-home assignment for Megaminds IT Services.
Per the assignment terms, the work is original and remains the
intellectual property of the candidate. Shared publicly as a portfolio
piece — feel free to read and learn from it, but please don't submit it as
your own work for a similar assessment.
