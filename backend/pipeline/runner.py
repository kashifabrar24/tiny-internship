from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import Dict
import uuid

from models import JobEvent, JobProgress, JobStatusResponse, SearchRequest, SourceCoverage
from pipeline.discovery import run_discovery
from pipeline.extraction import extract_candidates
from pipeline.normalization import normalize_and_deduplicate
from pipeline.ranking import score_and_rank
from pipeline.verification import verify_internships


# In-memory stateless job store for the current server session
JOBS: Dict[str, JobStatusResponse] = {}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def create_job(req: SearchRequest) -> str:
    job_id = str(uuid.uuid4())[:12]
    JOBS[job_id] = JobStatusResponse(
        job_id=job_id,
        state="running",
        stage="queued",
        progress=JobProgress(done=0, total=0),
        events=[JobEvent(t=_now_iso(), msg="Job queued.")],
    )
    asyncio.create_task(_run_pipeline(job_id, req))
    return job_id


async def _run_pipeline(job_id: str, req: SearchRequest) -> None:
    job = JOBS[job_id]
    call_counter: Dict[str, int] = {"search": 0, "fetch": 0, "agent": 0}

    def log_event(msg: str) -> None:
        job.events.append(JobEvent(t=_now_iso(), msg=msg))
        job.source_coverage.calls.search = call_counter.get("search", 0)
        job.source_coverage.calls.fetch = call_counter.get("fetch", 0)
        job.source_coverage.calls.agent = call_counter.get("agent", 0)

    def update_progress(done: int, total: int) -> None:
        job.progress = JobProgress(done=done, total=total)

    try:
        # Stage 1 & 2: Discovery
        job.stage = "discovery"
        log_event(f"Starting discovery in '{req.search_mode}' mode...")
        candidates = await run_discovery(req, call_counter, job.failed_sources, log_event)
        job.source_coverage.checked = len(candidates)
        update_progress(0, len(candidates))

        if not candidates:
            job.stage = "done"
            job.state = "done"
            log_event("No candidate URLs found for this query.")
            return

        # Stage 3: Extraction
        job.stage = "extraction"
        records = await extract_candidates(
            candidates,
            req.search_mode,
            call_counter,
            job.failed_sources,
            log_event,
            on_progress=update_progress,
        )

        # Stage 4: Normalization & Deduplication
        records = normalize_and_deduplicate(records)
        job.source_coverage.extracted = len(records)
        by_type: Dict[str, int] = {}
        for r in records:
            st = r.internship.source_type
            by_type[st] = by_type.get(st, 0) + 1
        job.source_coverage.by_source_type = by_type

        # Publish partial results before verification/ranking
        job.results = [r.internship for r in records[: req.max_results]]

        # Stage 6 (shortlisted verification) & Stage 5 (ranking)
        job.stage = "verification"
        records = await verify_internships(records, call_counter, log_event)
        job.results = [r.internship for r in records[: req.max_results]]

        job.stage = "ranking"
        records = await score_and_rank(records, req.profile, req.preferences, log_event)
        job.results = [r.internship for r in records[: req.max_results]]

        job.stage = "done"
        job.state = "done"
        log_event(f"Finished with {len(job.results)} verified internship(s).")
    except Exception as exc:
        job.state = "failed"
        job.error = str(exc)
        log_event(f"Pipeline error: {str(exc)[:200]}")
