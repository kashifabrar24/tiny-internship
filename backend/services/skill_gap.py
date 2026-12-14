from __future__ import annotations

import asyncio
from collections import Counter
from typing import Any, Dict, List, Optional

import httpx

from gemini_client import suggest_skill_gap_project
from models import Internship


async def _fetch_repo_details(client: httpx.AsyncClient, username: str, repo_name: str) -> Dict[str, Any]:
    """Fetch README and dependency manifests for a single public GitHub repo."""
    headers = {"Accept": "application/vnd.github.raw+json", "User-Agent": "TinyInternshipFinder/1.0"}
    readme_snippet = ""
    deps_snippet = ""

    try:
        r = await client.get(f"https://api.github.com/repos/{username}/{repo_name}/readme", headers=headers)
        if r.status_code == 200:
            readme_snippet = r.text[:1500]
    except Exception:
        pass

    for manifest in ("package.json", "requirements.txt", "pyproject.toml"):
        try:
            r = await client.get(
                f"https://api.github.com/repos/{username}/{repo_name}/contents/{manifest}",
                headers=headers,
            )
            if r.status_code == 200:
                deps_snippet += f"\n[{manifest}]\n{r.text[:1000]}"
        except Exception:
            pass

    return {
        "has_readme": bool(readme_snippet),
        "readme_excerpt": readme_snippet[:800],
        "manifests_excerpt": deps_snippet[:1200],
    }


async def fetch_github_profile_repos(username: str, deep: bool = False) -> Dict[str, Any]:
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

            if deep and repos_summary:
                top_repos = repos_summary[:5]
                details = await asyncio.gather(
                    *[_fetch_repo_details(client, clean_user, r["name"]) for r in top_repos]
                )
                for r, det in zip(top_repos, details):
                    r.update(det)
    except Exception as exc:
        return {"username": clean_user, "languages": [], "topics": [], "repos": [], "error": str(exc)[:120]}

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
    github_data = await fetch_github_profile_repos(github_username or "", deep=True)
    known_tokens = set()
    for lang in github_data.get("languages", []):
        known_tokens.add(lang.lower())
    for topic in github_data.get("topics", []):
        known_tokens.add(topic.lower())

    manifest_blob = ""
    for r in github_data.get("repos", []):
        known_tokens.add(str(r.get("name", "")).lower())
        manifest_blob += " " + str(r.get("manifests_excerpt", "")).lower() + " " + str(r.get("readme_excerpt", "")).lower()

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
            in_github = any(s_low in tok or tok in s_low for tok in known_tokens if len(tok) >= 2) or (
                len(s_low) >= 2 and s_low in manifest_blob
            )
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

    eval_data = await suggest_skill_gap_project(
        {
            "username": github_data.get("username"),
            "languages": github_data.get("languages", []),
            "topics": github_data.get("topics", []),
            "inspected_repos": github_data.get("repos", [])[:5],
        },
        top_missing[:5],
        role_titles,
    )

    return {
        "github": github_data,
        "top_missing": top_missing,
        "repo_reviews": eval_data.get("repo_reviews", []),
        "skills_to_improve": eval_data.get("skills_to_improve", []),
        "suggested_project": eval_data.get("suggested_project"),
    }
