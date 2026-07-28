# AI Resume Screener

An AI-assisted screening tool: upload a candidate's resume (PDF) and paste a job
description, get a structured match score with reasoning, matched/missing
skills, and a recommendation — persisted so recruiters can review past
screenings.

Built for the Megaminds IT Services Full-Stack AI Developer take-home
(Option A). Also doubles as a portfolio piece.

## Why this project

I'm currently applying to internships myself, across dozens of JDs — this
tool is built on genuine, first-hand understanding of what makes resume-to-JD
matching hard to do well and hard to trust as a black box. That shaped two
deliberate choices: the LLM output is schema-constrained and validated
(never raw text on the page), and every screening is stored, not thrown away
after one view.

## What makes this different from a typical resume screener

Most resume-screening demos stop at "upload → get a number." Two things here go further:

1. **Evidence-linked matches, not a black box.** Every matched skill comes
   with the exact resume phrase that justifies it — click a skill pill in
   the UI to see the quote. Recruiters increasingly don't trust opaque AI
   scores; this makes the score auditable instead of asking for blind
   trust.
2. **A second, independent ATS parseability score.** Separate from the
   AI-generated JD-fit score, a rule-based check (no LLM call, so no extra
   cost/latency) answers a different question: would a real ATS even parse
   this resume correctly? Page length, detectable contact info, standard
   section headers, single- vs multi-column layout, and content length are
   each checked and shown individually, not just folded into one score.
3. **Real per-recruiter accounts, not a shared anonymous history.** Every
   screening is scoped to the recruiter who ran it — a real signup/login
   flow with hashed passwords and JWTs, not just a UI toggle. Two
   recruiters using the same deployment never see each other's history,
   and a stolen/guessed screening ID can't be used to view someone else's
   result.

## Stack

- **Frontend**: React 19 + Vite + Tailwind CSS
- **Backend**: FastAPI (Python)
- **AI**: Groq API (`llama-3.3-70b-versatile`), JSON mode with an
  explicit schema in the system prompt, validated with Pydantic before it's
  trusted anywhere else in the app
- **Database**: PostgreSQL (SQLAlchemy ORM)

## Architecture

```
frontend/  React SPA — upload form, results view, history table
    |
    v  REST (multipart upload + JSON)
backend/   FastAPI — PDF extraction -> Groq call -> validation -> Postgres
    |
    v
PostgreSQL  screenings table (one row per screening)
```

See `PROJECT_REPORT.md` for the fuller writeup (architecture diagram, key
decisions, challenges, what I'd improve with more time).

## Local setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL running locally (or a hosted instance — Render/Supabase both
  have free tiers)
- A free Groq API key: https://console.groq.com/keys

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # optional but recommended
pip install -r requirements.txt

cp .env.example .env
# edit .env: set DATABASE_URL, GROQ_API_KEY, and JWT_SECRET_KEY

# make sure the database in DATABASE_URL exists, e.g.:
#   createdb resume_screener

uvicorn app.main:app --reload --port 8000
```

The API is now running at `http://localhost:8000`. Tables are created
automatically on startup. Interactive API docs: `http://localhost:8000/docs`.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env   # defaults to http://localhost:8000, edit if needed
npm run dev
```

The app is now running at `http://localhost:5173`.

## API

| Method | Path                     | Description                          |
|--------|--------------------------|---------------------------------------|
| POST   | `/api/auth/signup`       | Create a recruiter account, returns a JWT |
| POST   | `/api/auth/login`        | Log in, returns a JWT                |
| GET    | `/api/auth/me`           | Current user (requires auth)         |
| POST   | `/api/screen`            | Upload resume PDF + JD, get an AI fit score (with evidence-linked matched skills) plus an independent ATS parseability score — requires auth, scoped to the logged-in recruiter |
| GET    | `/api/screenings`        | List past screenings for the logged-in recruiter only — requires auth |
| GET    | `/api/screenings/{id}`   | Fetch one full screening result — requires auth, 404s if it belongs to another recruiter |
| GET    | `/health`                | Health check                         |

All routes except signup/login/health require an `Authorization: Bearer <token>` header.

## Deployment

- **Frontend** → Vercel (root directory: `frontend`)
- **Backend** → Render (root directory: `backend`, start command:
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT`)
- **Database** → Render PostgreSQL (free tier) or Supabase

Set `DATABASE_URL`, `GROQ_API_KEY`, and `JWT_SECRET_KEY` as environment
variables on the backend service, and `VITE_API_BASE_URL` (pointing at the
deployed backend URL) on the frontend.

## AI usage disclosure

Built with Claude as a coding assistant. Every architectural decision
(schema-validated structured output, single denormalized table, error-handling
strategy) is one I made and can walk through and defend — see
`PROJECT_REPORT.md`.
