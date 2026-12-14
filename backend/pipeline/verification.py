from __future__ import annotations

import asyncio
from typing import Callable, Dict, List

from models import InternshipStatus
from pipeline.extraction import ExtractedRecord
from tinyfish_client import tiny_fetch


CLOSED_SIGNALS = (
    "no longer accepting",
    "position filled",
    "position has been filled",
    "applications closed",
    "application closed",
    "job is closed",
    "this job has expired",
    "expired",
    "no longer available",
    "posting has closed",
)


def _has_closed_signal(text: str) -> bool:
    lower = (text or "").lower()
    return any(sig in lower for sig in CLOSED_SIGNALS)


def _compute_confidence(
    rec: ExtractedRecord,
    status: InternshipStatus,
    reverified: bool,
) -> float:
    """
    Documented confidence heuristic (0.0 - 1.0):
    - Base: 0.35
    - Source authority: +0.25 for employer_ats/official_career_site, +0.10 for job_platform
    - Explicit apply link found on page: +0.15
    - Deadline explicitly stated (not 'not stated'): +0.10
    - Live verification: +0.15 if re-verified open (or source_url == apply_url and open)
    """
    if status == "unverified":
        score = 0.25
    else:
        score = 0.35

    stype = rec.internship.source_type
    if stype in ("employer_ats", "official_career_site"):
        score += 0.25
    elif stype == "job_platform":
        score += 0.10

    if rec.explicit_apply_found:
        score += 0.15

    if rec.internship.deadline != "not stated":
        score += 0.10

    if status == "open" and reverified:
        score += 0.15

    return round(max(0.0, min(1.0, score)), 2)


async def verify_internships(
    records: List[ExtractedRecord],
    call_counter: Dict[str, int],
    log_event: Callable[[str], None],
) -> List[ExtractedRecord]:
    """Stage 6: Re-open apply_url when it differs from source_url and label open/closed/unverified."""
    if not records:
        return records

    log_event(f"Verifying live status for {len(records)} shortlisted internship(s)...")

    async def _verify_one(rec: ExtractedRecord) -> None:
        item = rec.internship
        if _has_closed_signal(rec.page_text):
            item.status = "closed"
            item.confidence = _compute_confidence(rec, "closed", reverified=True)
            return

        if item.apply_url and item.apply_url != item.source_url:
            res = await tiny_fetch(item.apply_url, call_counter)
            if not res.ok:
                item.status = "unverified"
                item.confidence = _compute_confidence(rec, "unverified", reverified=False)
                return
            if _has_closed_signal(res.text):
                item.status = "closed"
                item.confidence = _compute_confidence(rec, "closed", reverified=True)
                return
            item.status = "open"
            item.confidence = _compute_confidence(rec, "open", reverified=True)
            return

        # Same URL already fetched live in this run
        item.status = "open"
        item.confidence = _compute_confidence(rec, "open", reverified=True)

    await asyncio.gather(*[_verify_one(r) for r in records])
    log_event("Live verification complete.")
    return records
