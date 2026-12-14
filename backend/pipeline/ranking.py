from __future__ import annotations

from typing import Callable, Dict, List

from gemini_client import rank_internships
from models import SearchPreferences, StudentProfile
from pipeline.extraction import ExtractedRecord


async def score_and_rank(
    records: List[ExtractedRecord],
    profile: StudentProfile,
    preferences: SearchPreferences,
    log_event: Callable[[str], None],
) -> List[ExtractedRecord]:
    """Stage 5: Rank all extracted internships in one Gemini call and enforce grounding rules."""
    if not records:
        return records

    log_event(f"Ranking {len(records)} internship(s) against student profile...")
    payload = [r.internship.model_dump() for r in records]
    rankings = await rank_internships(payload, profile, preferences)
    by_id: Dict[str, dict] = {
        str(r.get("id")): r for r in rankings if isinstance(r, dict) and r.get("id")
    }

    for rec in records:
        item = rec.internship
        r = by_id.get(item.id)
        if not r:
            item.match_score = 50
            item.match_rationale = "Ranked with default score due to missing model ranking entry."
            continue

        allowed_skills_map = {s.lower(): s for s in item.skills_required}
        matched = []
        for s in r.get("matched_skills", []):
            if isinstance(s, str) and s.lower() in allowed_skills_map:
                matched.append(allowed_skills_map[s.lower()])

        missing = []
        for s in r.get("missing_skills", []):
            if isinstance(s, str) and s.lower() in allowed_skills_map:
                missing.append(allowed_skills_map[s.lower()])

        try:
            score = int(r.get("match_score", 50))
        except (TypeError, ValueError):
            score = 50
        score = max(0, min(100, score))

        eligibility_fit = str(r.get("eligibility_fit", "unclear")).lower()
        rationale = str(r.get("match_rationale") or "").strip() or "Scored against profile skills and preferences."

        if eligibility_fit == "no":
            if score > 40:
                score = 40
            if "eligib" not in rationale.lower():
                rationale = f"Eligibility mismatch (score capped at 40). {rationale}"

        item.match_score = score
        item.matched_skills = matched
        item.missing_skills = missing
        item.match_rationale = rationale

    records.sort(key=lambda rec: rec.internship.match_score or 0, reverse=True)
    log_event("Ranking complete.")
    return records
