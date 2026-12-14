from __future__ import annotations

import asyncio
from dataclasses import dataclass
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

import httpx

from cache import session_cache
from config import (
    AGENT_TIMEOUT_SEC,
    FETCH_TIMEOUT_SEC,
    SEARCH_TIMEOUT_SEC,
    TINYFISH_AGENT_URL,
    TINYFISH_API_KEY,
    TINYFISH_CONCURRENCY,
    TINYFISH_FETCH_URL,
    TINYFISH_SEARCH_URL,
)
from models import FailureReason


_tinyfish_sem = asyncio.Semaphore(TINYFISH_CONCURRENCY)

LOGIN_WALL_MARKERS = (
    "sign in to continue",
    "log in to continue",
    "please log in",
    "please sign in",
    "captcha",
    "verify you are human",
    "access denied",
    "cloudflare",
    "attention required!",
    "enable javascript and cookies",
    "just a moment...",
)


@dataclass
class SearchHit:
    url: str
    title: str
    snippet: str
    domain: str


@dataclass
class FetchResult:
    url: str
    final_url: str
    title: str
    text: str
    ok: bool
    error_reason: Optional[FailureReason] = None
    error_detail: str = ""
    from_cache: bool = False


@dataclass
class AgentResult:
    url: str
    text: str
    data: Optional[Dict[str, Any]]
    ok: bool
    error_reason: Optional[FailureReason] = None
    error_detail: str = ""
    from_cache: bool = False


def extract_domain(url: str) -> str:
    try:
        netloc = urlparse(url).netloc.lower()
        if netloc.startswith("www."):
            netloc = netloc[4:]
        return netloc
    except Exception:
        return ""


def _detect_wall_or_block(status_code: int, text: str) -> Optional[FailureReason]:
    if status_code in (401, 403):
        lower = (text or "").lower()
        if any(m in lower for m in ("captcha", "verify you are human", "cloudflare", "attention required")):
            return "captcha_or_login_wall"
        return "blocked"
    if status_code == 429:
        return "blocked"
    if status_code >= 400:
        return "http_error"
    lower = (text or "").lower()
    if len(lower) < 1500 and any(m in lower for m in LOGIN_WALL_MARKERS):
        return "captcha_or_login_wall"
    return None


def _require_key() -> None:
    if not TINYFISH_API_KEY:
        raise RuntimeError(
            "TINYFISH_API_KEY is not configured. Set it in backend/.env to run live web discovery."
        )


async def tiny_search(query: str, call_counter: Dict[str, int]) -> List[SearchHit]:
    """Call TinySearch GET endpoint with session caching and tolerant parsing."""
    _require_key()
    cached = session_cache.get_search(query)
    if cached is not None:
        return cached

    headers = {"X-API-Key": TINYFISH_API_KEY}
    async with _tinyfish_sem:
        call_counter["search"] = call_counter.get("search", 0) + 1
        async with httpx.AsyncClient(timeout=SEARCH_TIMEOUT_SEC) as client:
            resp = await asyncio.wait_for(
                client.get(
                    TINYFISH_SEARCH_URL,
                    params={"query": query},
                    headers=headers,
                ),
                timeout=SEARCH_TIMEOUT_SEC + 2.0,
            )
            resp.raise_for_status()
            payload = resp.json()

    raw_items: List[Dict[str, Any]] = []
    if isinstance(payload, list):
        raw_items = payload
    elif isinstance(payload, dict):
        for key in ("results", "data", "items", "organic"):
            if isinstance(payload.get(key), list):
                raw_items = payload[key]
                break

    hits: List[SearchHit] = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        url = str(item.get("url") or item.get("link") or "").strip()
        if not url.startswith("http"):
            continue
        hits.append(
            SearchHit(
                url=url,
                title=str(item.get("title") or "").strip(),
                snippet=str(item.get("snippet") or item.get("description") or "").strip(),
                domain=extract_domain(url),
            )
        )

    session_cache.set_search(query, hits)
    return hits


async def tiny_fetch(url: str, call_counter: Dict[str, int]) -> FetchResult:
    """Call TinyFetch POST endpoint for a single URL with caching and tolerant parsing."""
    _require_key()
    cached = session_cache.get_fetch(url)
    if cached is not None:
        return cached

    headers = {
        "X-API-Key": TINYFISH_API_KEY,
        "Content-Type": "application/json",
    }
    try:
        async with _tinyfish_sem:
            call_counter["fetch"] = call_counter.get("fetch", 0) + 1
            async with httpx.AsyncClient(timeout=FETCH_TIMEOUT_SEC) as client:
                resp = await asyncio.wait_for(
                    client.post(
                        TINYFISH_FETCH_URL,
                        json={"urls": [url]},
                        headers=headers,
                    ),
                    timeout=FETCH_TIMEOUT_SEC + 2.0,
                )
        if resp.status_code >= 400:
            reason = _detect_wall_or_block(resp.status_code, resp.text) or "http_error"
            res = FetchResult(
                url=url,
                final_url=url,
                title="",
                text="",
                ok=False,
                error_reason=reason,
                error_detail=f"HTTP {resp.status_code}",
            )
            session_cache.set_fetch(url, res)
            return res

        payload = resp.json()
    except (httpx.TimeoutException, asyncio.TimeoutError):
        return FetchResult(
            url=url,
            final_url=url,
            title="",
            text="",
            ok=False,
            error_reason="timeout",
            error_detail=f"Timed out after {FETCH_TIMEOUT_SEC}s",
        )
    except Exception as exc:
        return FetchResult(
            url=url,
            final_url=url,
            title="",
            text="",
            ok=False,
            error_reason="http_error",
            error_detail=str(exc)[:200],
        )

    # Parse tolerant shape
    item: Optional[Dict[str, Any]] = None
    if isinstance(payload, dict):
        errors = payload.get("errors")
        if isinstance(errors, list) and errors and not payload.get("results"):
            err0 = errors[0] if isinstance(errors[0], dict) else {"error": str(errors[0])}
            status_code = int(err0.get("status") or 0)
            err_msg = str(err0.get("error") or err0.get("message") or "fetch_error")
            reason = _detect_wall_or_block(status_code, err_msg) or "http_error"
            res = FetchResult(
                url=url,
                final_url=url,
                title="",
                text="",
                ok=False,
                error_reason=reason,
                error_detail=err_msg[:200],
            )
            session_cache.set_fetch(url, res)
            return res

        results = payload.get("results") or payload.get("data")
        if isinstance(results, list) and results:
            item = results[0] if isinstance(results[0], dict) else None
        elif "text" in payload or "content" in payload or "markdown" in payload:
            item = payload
    elif isinstance(payload, list) and payload and isinstance(payload[0], dict):
        item = payload[0]

    if not item:
        res = FetchResult(
            url=url,
            final_url=url,
            title="",
            text="",
            ok=False,
            error_reason="extraction_failed",
            error_detail="Empty TinyFetch payload",
        )
        session_cache.set_fetch(url, res)
        return res

    text = str(
        item.get("text")
        or item.get("markdown")
        or item.get("content")
        or item.get("body")
        or ""
    ).strip()
    final_url = str(item.get("final_url") or item.get("url") or url).strip()
    title = str(item.get("title") or "").strip()

    wall = _detect_wall_or_block(200, text)
    if wall:
        res = FetchResult(
            url=url,
            final_url=final_url,
            title=title,
            text=text,
            ok=False,
            error_reason=wall,
            error_detail="Login wall or CAPTCHA detected",
        )
        session_cache.set_fetch(url, res)
        return res

    res = FetchResult(
        url=url,
        final_url=final_url,
        title=title,
        text=text,
        ok=True,
    )
    session_cache.set_fetch(url, res)
    return res


async def tiny_agent(url: str, goal: str, call_counter: Dict[str, int]) -> AgentResult:
    """Call TinyAgent automation/run for JS-rendered pages or dynamic verification."""
    _require_key()
    cached = session_cache.get_agent(url, goal)
    if cached is not None:
        return cached

    headers = {
        "X-API-Key": TINYFISH_API_KEY,
        "Content-Type": "application/json",
    }
    try:
        async with _tinyfish_sem:
            call_counter["agent"] = call_counter.get("agent", 0) + 1
            async with httpx.AsyncClient(timeout=AGENT_TIMEOUT_SEC) as client:
                resp = await asyncio.wait_for(
                    client.post(
                        TINYFISH_AGENT_URL,
                        json={"url": url, "goal": goal},
                        headers=headers,
                    ),
                    timeout=AGENT_TIMEOUT_SEC + 5.0,
                )
        if resp.status_code >= 400:
            reason = _detect_wall_or_block(resp.status_code, resp.text) or "http_error"
            res = AgentResult(
                url=url,
                text="",
                data=None,
                ok=False,
                error_reason=reason,
                error_detail=f"HTTP {resp.status_code}",
            )
            session_cache.set_agent(url, goal, res)
            return res

        payload = resp.json()
    except (httpx.TimeoutException, asyncio.TimeoutError):
        return AgentResult(
            url=url,
            text="",
            data=None,
            ok=False,
            error_reason="timeout",
            error_detail=f"TinyAgent timed out after {AGENT_TIMEOUT_SEC}s",
        )
    except Exception as exc:
        return AgentResult(
            url=url,
            text="",
            data=None,
            ok=False,
            error_reason="http_error",
            error_detail=str(exc)[:200],
        )

    status = str(payload.get("status") or "").upper() if isinstance(payload, dict) else ""
    if status in ("FAILED", "ERROR", "CANCELLED"):
        err_detail = str(payload.get("error") or status)
        reason = _detect_wall_or_block(200, err_detail) or "extraction_failed"
        res = AgentResult(
            url=url,
            text="",
            data=None,
            ok=False,
            error_reason=reason,
            error_detail=err_detail[:200],
        )
        session_cache.set_agent(url, goal, res)
        return res

    raw_result = None
    if isinstance(payload, dict):
        raw_result = payload.get("result") or payload.get("output") or payload.get("data") or payload
    else:
        raw_result = payload

    if isinstance(raw_result, dict):
        import json
        text_repr = json.dumps(raw_result, ensure_ascii=False)
        data_dict = raw_result
    else:
        text_repr = str(raw_result or "")
        data_dict = None

    wall = _detect_wall_or_block(200, text_repr)
    if wall:
        res = AgentResult(
            url=url,
            text=text_repr,
            data=data_dict,
            ok=False,
            error_reason=wall,
            error_detail="Login wall or CAPTCHA encountered by TinyAgent",
        )
        session_cache.set_agent(url, goal, res)
        return res

    res = AgentResult(url=url, text=text_repr, data=data_dict, ok=True)
    session_cache.set_agent(url, goal, res)
    return res
