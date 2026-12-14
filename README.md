# TinyFish Internship Finder

Built for **TinyFish × GDG Build Day (VIT Vellore)** — Problem Statement 1: *Internship Finder* ("Find the right internship, not just any internship").

## Architecture & Key Principles
- **Stateless & Privacy-Preserving:** No login, no database, no persistent user data. Session cache is strictly in-memory. Resume text is never logged.
- **Read-and-Report Only:** Never submits applications, never logs in, and never bypasses CAPTCHAs or login walls. LinkedIn URLs are automatically skipped (`skipped_login_wall`) and reported transparently.
- **Zero Fabrication & Code-Level Grounding:** Missing fields are always `"not stated"`. After LLM extraction, `eligibility`, numeric `stipend`/`duration`, `deadline`, and `apply_url` are verified against the actual fetched page text in code.
- **TinyFish Cost & Reliability Strategy:**
  - `TinySearch` for live discovery across ATS boards and career sites.
  - `TinyFetch` (free) for page extraction, escalating to `TinyAgent` only when fetched text is `< 400` characters (capped at 3 Agent calls per run).
  - Bounded concurrency (`asyncio.Semaphore(3)`), per-source timeouts (40s Fetch / 90s Agent), and in-memory session caching.

## Confidence Score Heuristic (`0.0` – `1.0`)
Computed deterministically in `backend/pipeline/verification.py`:
- **Base:** `0.35` (`0.25` if `status == "unverified"`)
- **Source Authority:** `+0.25` for `employer_ats` or `official_career_site`; `+0.10` for `job_platform`
- **Explicit Apply Link:** `+0.15` if an explicit `apply_url` was found in the page text
- **Stated Deadline:** `+0.10` if `deadline != "not stated"`
- **Live Verification:** `+0.15` if re-verified `open` at runtime

## Quick Start

### 1. Backend
```powershell
cd backend
copy .env.example .env
# Edit backend/.env and add TINYFISH_API_KEY and GEMINI_API_KEY
.\.venv\Scripts\activate
uvicorn main:app --reload --port 8000
```

Run backend tests:
```powershell
backend\.venv\Scripts\pytest backend\tests\test_pipeline.py -v
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` to `http://localhost:8000`.
