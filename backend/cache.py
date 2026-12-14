from __future__ import annotations

import time
from typing import Any, Dict, Optional, Tuple


class InMemorySessionCache:
    """Stateless, session-only in-memory cache for TinyFish search, fetch, and agent responses."""

    def __init__(self, ttl_seconds: int = 1800) -> None:
        self._ttl = ttl_seconds
        self._search_cache: Dict[str, Tuple[float, Any]] = {}
        self._fetch_cache: Dict[str, Tuple[float, Any]] = {}
        self._agent_cache: Dict[str, Tuple[float, Any]] = {}

    def _get(self, store: Dict[str, Tuple[float, Any]], key: str) -> Optional[Any]:
        item = store.get(key)
        if not item:
            return None
        ts, val = item
        if time.time() - ts > self._ttl:
            store.pop(key, None)
            return None
        return val

    def _set(self, store: Dict[str, Tuple[float, Any]], key: str, val: Any) -> None:
        store[key] = (time.time(), val)

    def get_search(self, query: str) -> Optional[Any]:
        return self._get(self._search_cache, query.strip().lower())

    def set_search(self, query: str, val: Any) -> None:
        self._set(self._search_cache, query.strip().lower(), val)

    def get_fetch(self, url: str) -> Optional[Any]:
        return self._get(self._fetch_cache, url.strip())

    def set_fetch(self, url: str, val: Any) -> None:
        self._set(self._fetch_cache, url.strip(), val)

    def get_agent(self, url: str, goal: str) -> Optional[Any]:
        key = f"{url.strip()}||{goal.strip()}"
        return self._get(self._agent_cache, key)

    def set_agent(self, url: str, goal: str, val: Any) -> None:
        key = f"{url.strip()}||{goal.strip()}"
        self._set(self._agent_cache, key, val)


session_cache = InMemorySessionCache()
