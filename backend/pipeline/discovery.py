from __future__ import annotations

import asyncio
from dataclasses import dataclass
from typing import Callable, Dict, List, Set
from urllib.parse import urlparse

from config import MAX_CANDIDATES_PER_RUN, MAX_PER_DOMAIN
from gemini_client import generate_discovery_queries
from models import FailedSource, SearchRequest, SourceType
from tinyfish_client import extract_domain, tiny_search


ATS_DOMAINS = (
    "greenhouse.io",
    "boards.greenhouse.io",
    "job-boards.greenhouse.io",
    "jobs.lever.co",
    "lever.co",
    "jobs.ashbyhq.com",
    "ashbyhq.com",
    "myworkdayjobs.com",
    "smartrecruiters.com",
    "jobs.smartrecruiters.com",
    "icims.com",
    "workable.com",
    "apply.workable.com",
    "breezy.hr",
    "recruitee.com",
    "bamboohr.com",
    "rippling.com",
    "wellfound.com",
)

JOB_PLATFORM_DOMAINS = (
    "unstop.com",
    "internshala.com",
    "indeed.com",
    "glassdoor.com",
    "glassdoor.co.in",
    "naukri.com",
    "simplyhired.com",
    "ziprecruiter.com",
    "monster.com",
    "foundit.in",
    "angel.co",
    "ycombinator.com",
    "workatastartup.com",
    "builtin.com",
    "levels.fyi",
    "prosple.com",
)

AUTHORITY_RANK: Dict[SourceType, int] = {
    "employer_ats": 4,
    "official_career_site": 3,
    "job_platform": 2,
    "other": 1,
}


@dataclass
class DiscoveryCandidate:
    url: str
    domain: str
    source_type: SourceType
    is_target: bool
    title: str = ""
    snippet: str = ""


def classify_source_type(url: str, domain: str, target_companies: List[str]) -> SourceType:
    d = domain.lower()
    if any(ats in d for ats in ATS_DOMAINS):
        return "employer_ats"
    if any(plat in d for plat in JOB_PLATFORM_DOMAINS):
        return "job_platform"
    lower_url = url.lower()
    if any(k in lower_url for k in ("/career", "/jobs", "careers.", "jobs.")):
        return "official_career_site"
    for tc in target_companies:
        token = tc.lower().replace("https://", "").replace("http://", "").split(".")[0].strip()
        if token and len(token) >= 2 and token in d:
            return "official_career_site"
    return "other"


def _is_linkedin(domain: str) -> bool:
    return "linkedin.com" in domain.lower()


def _is_url(value: str) -> bool:
    v = value.strip().lower()
    return v.startswith("http://") or v.startswith("https://")


def _matches_target(url: str, domain: str, title: str, target_names: List[str]) -> bool:
    hay = f"{url} {domain} {title}".lower()
    for name in target_names:
        token = name.lower().strip()
        if token and token in hay:
            return True
    return False


async def run_discovery(
    req: SearchRequest,
    call_counter: Dict[str, int],
    failed_sources: List[FailedSource],
    log_event: Callable[[str], None],
) -> List[DiscoveryCandidate]:
    """Stage 2: Discover candidate URLs via TinySearch based on search_mode."""
    candidates_by_url: Dict[str, DiscoveryCandidate] = {}
    seen_linkedin: Set[str] = set()

    target_urls: List[str] = []
    target_names: List[str] = []
    for item in req.target_companies:
        if _is_url(item):
            target_urls.append(item.strip())
        else:
            target_names.append(item.strip())

    # Direct target URLs
    for t_url in target_urls:
        dom = extract_domain(t_url)
        if _is_linkedin(dom):
            if t_url not in seen_linkedin:
                seen_linkedin.add(t_url)
                failed_sources.append(
                    FailedSource(
                        url=t_url,
                        domain=dom,
                        reason="skipped_login_wall",
                        detail="LinkedIn requires login and is skipped to respect access controls.",
                    )
                )
            continue
        stype = classify_source_type(t_url, dom, req.target_companies)
        candidates_by_url[t_url] = DiscoveryCandidate(
            url=t_url,
            domain=dom,
            source_type=stype,
            is_target=True,
        )

    queries: List[TupleQuery] = []  # (query_str, is_target_query)
    search_tasks = []

    if req.search_mode in ("target", "hybrid") and target_names:
        for name in target_names[:5]:
            q = f"{name} internship careers"
            queries.append((q, True))

    if req.search_mode in ("discover", "hybrid"):
        log_event("Generating live-web search queries from profile...")
        gen_queries = await generate_discovery_queries(req.profile, req.preferences)
        for q in gen_queries:
            queries.append((q, False))

    if queries:
        log_event(f"Running {len(queries)} TinySearch queries...")

        async def _exec_query(q: str, is_t: bool):
            try:
                hits = await tiny_search(q, call_counter)
                return q, is_t, hits, None
            except Exception as exc:
                return q, is_t, [], exc

        results = await asyncio.gather(*[_exec_query(q, is_t) for q, is_t in queries])
        for q, is_t, hits, exc in results:
            if exc is not None:
                log_event(f"Search query failed ({q}): {str(exc)[:100]}")
                continue
            for hit in hits:
                if _is_linkedin(hit.domain):
                    if hit.url not in seen_linkedin:
                        seen_linkedin.add(hit.url)
                        failed_sources.append(
                            FailedSource(
                                url=hit.url,
                                domain=hit.domain,
                                reason="skipped_login_wall",
                                detail="LinkedIn skipped (login wall).",
                            )
                        )
                    continue
                is_target_hit = is_t or _matches_target(hit.url, hit.domain, hit.title, target_names)
                if hit.url in candidates_by_url:
                    if is_target_hit:
                        candidates_by_url[hit.url].is_target = True
                    continue
                stype = classify_source_type(hit.url, hit.domain, req.target_companies)
                candidates_by_url[hit.url] = DiscoveryCandidate(
                    url=hit.url,
                    domain=hit.domain,
                    source_type=stype,
                    is_target=is_target_hit,
                    title=hit.title,
                    snippet=hit.snippet,
                )

    ranked_candidates = sorted(
        candidates_by_url.values(),
        key=lambda c: (1 if c.is_target else 0, AUTHORITY_RANK.get(c.source_type, 1)),
        reverse=True,
    )

    # For target mode, ensure we only keep target-related candidates
    if req.search_mode == "target":
        ranked_candidates = [c for c in ranked_candidates if c.is_target]

    # Enforce per-domain diversity cap so one slow domain never monopolizes all slots
    capped: List[DiscoveryCandidate] = []
    domain_counts: Dict[str, int] = {}
    for c in ranked_candidates:
        cnt = domain_counts.get(c.domain, 0)
        if cnt >= MAX_PER_DOMAIN:
            continue
        domain_counts[c.domain] = cnt + 1
        capped.append(c)
        if len(capped) >= MAX_CANDIDATES_PER_RUN:
            break

    log_event(f"Discovered {len(candidates_by_url)} unique URLs; selected top {len(capped)} diverse candidates for extraction.")
    return capped
