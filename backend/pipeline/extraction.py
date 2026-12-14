from __future__ import annotations

import asyncio
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional, Tuple

from config import MAX_AGENT_CALLS_PER_RUN, MIN_FETCH_TEXT_CHARS
from gemini_client import extract_internship_from_text
from models import FailedSource, Internship, SearchMode, SourceType
from pipeline.discovery import DiscoveryCandidate
from tinyfish_client import extract_domain, tiny_agent, tiny_fetch


ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
NUMBER_RE = re.compile(r"\d+(?:[.,]\d+)?")


@dataclass
class ExtractedRecord:
    internship: Internship
    page_text: str
    explicit_apply_found: bool


def _norm_ws_lower(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip()).lower()


def ground_eligibility(raw_val: Any, page_text: str) -> str:
    val = str(raw_val or "").strip()
    if not val or val.lower() == "not stated":
        return "not stated"
    if _norm_ws_lower(val) in _norm_ws_lower(page_text):
        return val
    return "not stated"


def ground_numeric_field(raw_val: Any, page_text: str) -> str:
    val = str(raw_val or "").strip()
    if not val or val.lower() == "not stated":
        return "not stated"
    nums = NUMBER_RE.findall(val)
    if not nums:
        return "not stated"
    clean_text = page_text.replace(",", "")
    for num in nums:
        clean_num = num.replace(",", "")
        if re.search(rf"(?<!\d){re.escape(clean_num)}(?!\d)", clean_text):
            return val
    return "not stated"


def ground_deadline(raw_val: Any, page_text: str) -> str:
    val = str(raw_val or "").strip()
    if not val or val.lower() == "not stated":
        return "not stated"
    if val.lower() == "rolling":
        if any(w in page_text.lower() for w in ("rolling", "ongoing", "open until filled", "continuous")):
            return "rolling"
        return "not stated"
    if ISO_DATE_RE.match(val):
        year = val[:4]
        if year in page_text:
            return val
    return "not stated"


def ground_apply_url(raw_val: Any, page_text: str, fallback_url: str) -> Tuple[str, bool]:
    val = str(raw_val or "").strip()
    if val.startswith("http") and val in page_text:
        return val, True
    return fallback_url, False


def _clean_text_field(raw_val: Any) -> str:
    val = str(raw_val or "").strip()
    return val if val else "not stated"


async def extract_candidates(
    candidates: List[DiscoveryCandidate],
    search_mode: SearchMode,
    call_counter: Dict[str, int],
    failed_sources: List[FailedSource],
    log_event: Callable[[str], None],
    on_progress: Optional[Callable[[int, int], None]] = None,
) -> List[ExtractedRecord]:
    """Stage 3: Fetch with TinyFetch (escalate to TinyAgent if <400 chars), extract & ground in code."""
    agent_lock = asyncio.Lock()
    agent_used = 0
    total = len(candidates)
    done_count = 0
    records: List[ExtractedRecord] = []

    async def _process_one(idx: int, cand: DiscoveryCandidate) -> Optional[ExtractedRecord]:
        nonlocal agent_used, done_count
        log_event(f"Fetching [{cand.domain}] {cand.url[:70]}...")
        fetch_res = await tiny_fetch(cand.url, call_counter)

        page_text = fetch_res.text if fetch_res.ok else ""
        final_url = fetch_res.final_url or cand.url

        # Escalate to TinyAgent only if page text is under MIN_FETCH_TEXT_CHARS
        if (not fetch_res.ok and fetch_res.error_reason == "extraction_failed") or (
            fetch_res.ok and len(page_text) < MIN_FETCH_TEXT_CHARS
        ):
            use_agent = False
            async with agent_lock:
                if agent_used < MAX_AGENT_CALLS_PER_RUN:
                    agent_used += 1
                    use_agent = True

            if use_agent:
                log_event(f"Page text < {MIN_FETCH_TEXT_CHARS} chars on {cand.domain}; escalating to TinyAgent...")
                goal = (
                    "Read the full internship job posting on this page. "
                    "Return all visible text including title, company, location, work mode, duration, "
                    "stipend/compensation, eligibility, required skills, deadline, and apply link."
                )
                agent_res = await tiny_agent(cand.url, goal, call_counter)
                if agent_res.ok and len(agent_res.text) >= len(page_text):
                    page_text = agent_res.text
                elif not agent_res.ok and not fetch_res.ok:
                    failed_sources.append(
                        FailedSource(
                            url=cand.url,
                            domain=cand.domain,
                            reason=agent_res.error_reason or "extraction_failed",
                            detail=agent_res.error_detail,
                        )
                    )
                    done_count += 1
                    if on_progress:
                        on_progress(done_count, total)
                    return None
        elif not fetch_res.ok:
            failed_sources.append(
                FailedSource(
                    url=cand.url,
                    domain=cand.domain,
                    reason=fetch_res.error_reason or "http_error",
                    detail=fetch_res.error_detail,
                )
            )
            done_count += 1
            if on_progress:
                on_progress(done_count, total)
            return None

        if len(page_text.strip()) < 80:
            failed_sources.append(
                FailedSource(
                    url=cand.url,
                    domain=cand.domain,
                    reason="extraction_failed",
                    detail="Insufficient readable text after fetch.",
                )
            )
            done_count += 1
            if on_progress:
                on_progress(done_count, total)
            return None

        try:
            raw = await extract_internship_from_text(final_url, page_text)
        except Exception as exc:
            failed_sources.append(
                FailedSource(
                    url=cand.url,
                    domain=cand.domain,
                    reason="extraction_failed",
                    detail=f"LLM extraction error: {str(exc)[:140]}",
                )
            )
            done_count += 1
            if on_progress:
                on_progress(done_count, total)
            return None

        if not raw.get("is_internship", False):
            log_event(f"Filtered out non-internship or full-time role at {cand.domain}.")
            done_count += 1
            if on_progress:
                on_progress(done_count, total)
            return None

        # Code-level grounding
        eligibility = ground_eligibility(raw.get("eligibility"), page_text)
        stipend = ground_numeric_field(raw.get("stipend"), page_text)
        duration = ground_numeric_field(raw.get("duration"), page_text)
        deadline = ground_deadline(raw.get("deadline"), page_text)
        apply_url, explicit_apply = ground_apply_url(raw.get("apply_url"), page_text, final_url)

        posted_raw = str(raw.get("posted_date") or "").strip()
        posted_date = posted_raw if ISO_DATE_RE.match(posted_raw) and posted_raw[:4] in page_text else "not stated"

        skills_raw = raw.get("skills_required")
        skills = (
            [str(s).strip() for s in skills_raw if isinstance(s, str) and s.strip()]
            if isinstance(skills_raw, list)
            else []
        )

        work_mode_raw = str(raw.get("work_mode") or "not stated").strip().lower()
        if work_mode_raw not in ("remote", "hybrid", "on-site"):
            work_mode_raw = "not stated"

        retrieved_at = datetime.now(timezone.utc).isoformat()
        dom = extract_domain(final_url) or cand.domain

        internship = Internship(
            id=f"intern-{idx+1}",
            search_mode=search_mode,
            company=_clean_text_field(raw.get("company")),
            role_title=_clean_text_field(raw.get("role_title")),
            source_type=cand.source_type,
            source_url=final_url,
            source_domain=dom,
            location=_clean_text_field(raw.get("location")),
            work_mode=work_mode_raw,
            duration=duration,
            stipend=stipend,
            eligibility=eligibility,
            skills_required=skills,
            deadline=deadline,
            posted_date=posted_date,
            apply_url=apply_url,
            preferred_source=final_url,
            all_source_urls=[final_url],
            retrieved_at=retrieved_at,
        )
        done_count += 1
        if on_progress:
            on_progress(done_count, total)
        return ExtractedRecord(
            internship=internship,
            page_text=page_text,
            explicit_apply_found=explicit_apply,
        )

    results = await asyncio.gather(*[_process_one(i, c) for i, c in enumerate(candidates)])
    for r in results:
        if r is not None:
            records.append(r)

    log_event(f"Extracted {len(records)} internship(s) from {total} candidate page(s).")
    return records
