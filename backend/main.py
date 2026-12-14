from __future__ import annotations

import io
from pathlib import Path
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pypdf import PdfReader

from models import (
    CalendarCheckRequest,
    JobStatusResponse,
    SearchRequest,
    SkillGapRequest,
    TailorResumeRequest,
)
from pipeline.runner import JOBS, create_job
from services.calendar_service import check_calendar_clashes
from services.resume_tailor import tailor_for_internship
from services.skill_gap import analyze_skill_gap


app = FastAPI(title="TinyFish Internship Finder API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok"}


@app.post("/api/search", status_code=202)
async def start_search(req: SearchRequest) -> dict:
    job_id = create_job(req)
    return {"job_id": job_id}


@app.get("/api/jobs/{job_id}", response_model=JobStatusResponse)
async def get_job_status(job_id: str) -> JobStatusResponse:
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@app.post("/api/skill-gap")
async def skill_gap(req: SkillGapRequest) -> dict:
    job = JOBS.get(req.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return await analyze_skill_gap(
        job.results,
        github_username=req.github_username,
        resume_text=req.resume_text,
    )


@app.post("/api/tailor")
async def tailor_resume(req: TailorResumeRequest) -> dict:
    job = JOBS.get(req.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    target = next((r for r in job.results if r.id == req.internship_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Internship not found in job results")
    return await tailor_for_internship(
        target,
        resume_text=req.resume_text,
        github_username=req.github_username,
    )


@app.post("/api/parse-pdf")
async def parse_pdf(file: UploadFile = File(...)) -> dict:
    """Stateless PDF text extractor for Resume or LinkedIn 'Save to PDF' uploads."""
    if not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a .pdf file")
    content = await file.read()
    try:
        reader = PdfReader(io.BytesIO(content))
        pages_text = [p.extract_text() or "" for p in reader.pages[:10]]
        text = "\n".join(t.strip() for t in pages_text if t.strip())
        if not text:
            raise HTTPException(status_code=400, detail="Could not extract readable text from PDF")
        return {"text": text[:12000]}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid PDF: {str(exc)[:120]}")


@app.post("/api/calendar-check")
async def calendar_check(req: CalendarCheckRequest) -> dict:
    job = JOBS.get(req.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return await check_calendar_clashes(
        job.results,
        use_vit_preset=req.use_vit_preset,
        ics_content=req.ics_content,
        ical_url=req.ical_url,
    )


# Serve built React SPA when deployed as a single web service (e.g., Render / Railway)
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/")
    async def serve_spa_root():
        return FileResponse(FRONTEND_DIST / "index.html")

    @app.get("/{full_path:path}")
    async def serve_spa_fallback(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        candidate = FRONTEND_DIST / full_path
        if candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
