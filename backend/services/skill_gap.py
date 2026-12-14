from __future__ import annotations

from collections import Counter
from typing import Any, Dict, List, Optional

import httpx

from gemini_client import suggest_skill_gap_project
from models import Internship


async def fetch_github_profile_repos(username: str) -> Dict[str, Any]:
    """Fetch public GitHub repositories using the public REST API (no auth, no TinyFish credits)."""
    clean_user = (username or "").strip().lstrip("@")
    if not clean_user:
        return {"username": None, "languages": [], "topics": [], "repos": [], "error": None}

    url = f"https://api.github.com/users/{clean_user}/repos"
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "TinyInternshipFinder/1.0"}
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(url, params={"per_page": 30, "sort": "pushed"}, headers=headers)
        if resp.status_code == 404:
            return {"username": clean_user, "languages": [], "topics": [], "repos": [], "error": "GitHub user not found"}
        if resp.status_code >= 400:
            return {"username": clean_user, "languages": [], "topics": [], "repos": [], "error": f"GitHub API HTTP {resp.status_code}"}
        data = resp.json()
    except Exception as exc:
        return {"username": clean_user, "languages": [], "topics": [], "repos": [], "error": str(exc)[:120]}

    if not isinstance(data, list):
        return {"username": clean_user, "languages": [], "topics": [], "repos": [], "error": "Unexpected GitHub response"}

    lang_counts: Counter[str] = Counter()
    topics_set = set()
    repos_summary: List[Dict[str, Any]] = []

    for repo in data:
        if not isinstance(repo, dict) or repo.get("fork"):
            continue
        lang = repo.get("language")
        if lang:
            lang_counts[str(lang)] += 1
        for t in repo.get("topics") or []:
            if isinstance(t, str) and t.strip():
                topics_set.add(t.strip().lower())
        repos_summary.append(
            {
                "name": repo.get("name", ""),
                "description": (repo.get("description") or "")[:180],
                "language": lang or "",
                "topics": repo.get("topics") or [],
                "stars": repo.get("stargazers_count", 0),
                "url": repo.get("html_url", ""),
            }
        )

    return {
        "username": clean_user,
        "languages": [k for k, _ in lang_counts.most_common(12)],
        "topics": sorted(topics_set)[:20],
        "repos": repos_summary[:12],
        "error": None,
    }


async def analyze_skill_gap(
    results: List[Internship],
    github_username: Optional[str] = None,
    resume_text: Optional[str] = None,
) -> Dict[str, Any]:
    github_data = await fetch_github_profile_repos(github_username or "")
    known_tokens = set()
    for lang in github_data.get("languages", []):
        known_tokens.add(lang.lower())
    for topic in github_data.get("topics", []):
        known_tokens.add(topic.lower())
    for r in github_data.get("repos", []):
        known_tokens.add(str(r.get("name", "")).lower())

    resume_lower = (resume_text or "").lower()

    missing_counter: Counter[str] = Counter()
    roles_needing_map: Dict[str, List[str]] = {}
    role_titles: List[str] = []

    for item in results[:10]:
        role_label = f"{item.company} — {item.role_title}"
        role_titles.append(role_label)

        candidate_missing = item.missing_skills if item.missing_skills else item.skills_required
        for skill in candidate_missing:
            s_clean = skill.strip()
            if not s_clean:
                continue
            s_low = s_clean.lower()
            # Check if present in GitHub or resume
            in_github = any(s_low in tok or tok in s_low for tok in known_tokens if len(tok) >= 2)
            in_resume = bool(resume_lower and s_low in resume_lower)
            if in_github or in_resume:
                continue
            missing_counter[s_clean] += 1
            roles_needing_map.setdefault(s_clean, [])
            if role_label not in roles_needing_map[s_clean]:
                roles_needing_map[s_clean].append(role_label)

    top_missing = [
        {"skill": skill, "roles_needing": count, "roles": roles_needing_map.get(skill, [])[:3]}
        for skill, count in missing_counter.most_common(8)
    ]

    suggested_project = await suggest_skill_gap_project(
        {
            "username": github_data.get("username"),
            "languages": github_data.get("languages", []),
            "topics": github_data.get("topics", []),
        },
        top_missing[:5],
        role_titles,
    )

    return {
        "github": github_data,
        "top_missing": top_missing,
        "suggested_project": suggested_project,
    }
