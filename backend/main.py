from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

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


@app.post("/api/calendar-check")
async def calendar_check(req: CalendarCheckRequest) -> dict:
    job = JOBS.get(req.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return check_calendar_clashes(
        job.results,
        use_vit_preset=req.use_vit_preset,
        ics_content=req.ics_content,
    )
