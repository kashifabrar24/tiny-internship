from __future__ import annotations

from typing import Any, Dict, Optional

from gemini_client import tailor_resume_truth_locked
from models import Internship
from services.skill_gap import fetch_github_profile_repos


async def tailor_for_internship(
    internship: Internship,
    resume_text: Optional[str] = None,
    github_username: Optional[str] = None,
) -> Dict[str, Any]:
    github_data = await fetch_github_profile_repos(github_username or "")
    return await tailor_resume_truth_locked(
        internship.model_dump(),
        resume_text or "",
        github_data.get("repos", []),
    )
