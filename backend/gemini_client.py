from __future__ import annotations

import asyncio
import json
import re
from typing import Any, Dict, List, Optional

from google import genai
from google.genai import types

from config import GEMINI_API_KEY, GEMINI_CONCURRENCY, GEMINI_MODEL, GEMINI_TIMEOUT_SEC
from models import SearchPreferences, StudentProfile


_gemini_sem = asyncio.Semaphore(GEMINI_CONCURRENCY)
_client: Optional[genai.Client] = None


def _get_client() -> genai.Client:
    global _client
    if not GEMINI_API_KEY:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. Set it in backend/.env."
        )
    if _client is None:
        _client = genai.Client(api_key=GEMINI_API_KEY)
    return _client


def _strip_json_fences(raw: str) -> str:
    text = raw.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


FALLBACK_MODELS = [
    GEMINI_MODEL,
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
]


async def _call_gemini_json(prompt: str, temperature: float = 0.1) -> Any:
    """Call Gemini with hard timeout and fast fallback on transient 429/5xx."""
    client = _get_client()

    candidates: List[str] = []
    for m in FALLBACK_MODELS:
        if m and m not in candidates:
            candidates.append(m)

    async def _invoke(model_name: str) -> str:
        def _sync_call() -> str:
            resp = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=temperature,
                    response_mime_type="application/json",
                ),
            )
            return resp.text or "{}"

        return await asyncio.wait_for(asyncio.to_thread(_sync_call), timeout=GEMINI_TIMEOUT_SEC)

    async with _gemini_sem:
        last_exc: Optional[Exception] = None
        for idx, model_name in enumerate(candidates):
            try:
                raw = await _invoke(model_name)
                cleaned = _strip_json_fences(raw)
                return json.loads(cleaned)
            except Exception as exc:
                last_exc = exc
                msg = str(exc).lower()
                transient = isinstance(exc, asyncio.TimeoutError) or any(
                    code in msg
                    for code in ("429", "500", "502", "503", "504", "404", "resource_exhausted", "unavailable", "not_found", "timeout")
                )
                if transient and idx < len(candidates) - 1:
                    await asyncio.sleep(0.8)
                    continue
                raise
        if last_exc:
            raise last_exc
        return {}


async def generate_discovery_queries(
    profile: StudentProfile,
    preferences: SearchPreferences,
) -> List[str]:
    """Ask Gemini for 4 short live-web search queries without site: operators."""
    skills = ", ".join(profile.skills[:10]) or "software engineering"
    roles = ", ".join(profile.preferred_roles[:5]) or "Software Engineering Intern"
    loc = preferences.location or ""
    domains = ", ".join(preferences.domains[:4]) or ""

    prompt = f"""Generate exactly 4 short web search queries to find currently open student internships matching this profile.
Rules:
- Do NOT use `site:` operators.
- Cover title synonyms across queries (e.g. intern, trainee, apprentice, graduate engineer, summer analyst).
- Include ATS board names in plain words across some queries (e.g. greenhouse, lever, ashby, smartrecruiters).
- Keep each query 4 to 9 words.
- Return JSON: {{"queries": ["q1", "q2", "q3", "q4"]}}

Profile:
- Preferred roles: {roles}
- Skills: {skills}
- Degree: {profile.degree or "B.Tech / Undergraduate"} (Grad year {profile.graduation_year})
- Preferred location: {loc or "any"}
- Preferred domains: {domains or "any"}
"""
    try:
        data = await _call_gemini_json(prompt, temperature=0.2)
        queries = data.get("queries", []) if isinstance(data, dict) else []
        cleaned = [str(q).strip() for q in queries if isinstance(q, str) and q.strip()]
        if cleaned:
            return cleaned[:4]
    except Exception:
        pass

    # Deterministic fallback derived from user input (no hardcoded companies)
    base_role = profile.preferred_roles[0] if profile.preferred_roles else "software engineering"
    top_skill = profile.skills[0] if profile.skills else "programming"
    loc_part = f" {loc}" if loc else ""
    return [
        f"{base_role} intern {top_skill} greenhouse lever{loc_part}".strip(),
        f"{base_role} summer analyst trainee ashby smartrecruiters".strip(),
        f"{top_skill} apprentice graduate engineer intern careers{loc_part}".strip(),
        f"{base_role} internship apply {profile.graduation_year}".strip(),
    ]


async def extract_internship_from_text(url: str, page_text: str) -> Dict[str, Any]:
    """Extract structured internship fields from a single page's text."""
    truncated = page_text[:18000]
    prompt = f"""Extract internship details strictly from the provided web page text.
Rules:
1. If this is a full-time permanent role that merely mentions interns, or not an internship/trainee/apprenticeship/co-op role, set "is_internship": false.
2. NEVER invent or guess any field. If a field is not explicitly present in the text, return "not stated" (or [] for skills_required).
3. "role_title": copy the exact role title as posted.
4. "eligibility": copy the EXACT verbatim sentence or clause from the page text describing degree/year/eligibility, or "not stated".
5. "deadline": return ISO YYYY-MM-DD if an explicit date is in the text, or "rolling" if rolling/ongoing, else "not stated".
6. "posted_date": return ISO YYYY-MM-DD if explicitly stated, else "not stated".
7. "work_mode": one of "remote", "hybrid", "on-site", or "not stated".
8. "apply_url": extract an explicit apply link URL from the text if present, else "not stated".

Return JSON with exact keys:
{{
  "is_internship": true/false,
  "company": "string",
  "role_title": "string",
  "location": "string",
  "work_mode": "remote|hybrid|on-site|not stated",
  "duration": "string",
  "stipend": "string",
  "eligibility": "string",
  "skills_required": ["string"],
  "deadline": "YYYY-MM-DD|rolling|not stated",
  "posted_date": "YYYY-MM-DD|not stated",
  "apply_url": "string"
}}

Page URL: {url}
Page Text:
{truncated}
"""
    data = await _call_gemini_json(prompt, temperature=0.0)
    if not isinstance(data, dict):
        return {"is_internship": False}
    return data


async def rank_internships(
    internships: List[Dict[str, Any]],
    profile: StudentProfile,
    preferences: SearchPreferences,
) -> List[Dict[str, Any]]:
    """Rank all extracted internships in one Gemini call."""
    if not internships:
        return []

    items_for_prompt = [
        {
            "id": item["id"],
            "company": item["company"],
            "role_title": item["role_title"],
            "location": item["location"],
            "work_mode": item["work_mode"],
            "duration": item["duration"],
            "stipend": item["stipend"],
            "eligibility": item["eligibility"],
            "skills_required": item["skills_required"],
        }
        for item in internships
    ]

    prompt = f"""Rank these internships for the student profile below.
Rules:
1. "matched_skills" and "missing_skills" MUST ONLY contain items from that internship's "skills_required" list. Treat synonyms as equal (e.g. ML = Machine Learning, JS = JavaScript, TS = TypeScript, ReactJS = React).
2. "eligibility_fit": "yes", "no", or "unclear" against the student's degree and graduation year.
3. "match_score": integer 0-100 using the full score range to differentiate strong fits from weak fits.
   - If eligibility_fit is "no" (explicit mismatch), cap match_score at 40 and note the mismatch in match_rationale.
   - Preferences (location, work_mode, min_duration_months, min_stipend, domains) and resume_text only adjust the ranking score; mention any preference alignment or mismatch visibly in match_rationale.
4. "match_rationale": 1-2 concise sentences explaining the score, skill fit, and any preference/eligibility notes.

Student Profile:
- Skills: {profile.skills}
- Preferred roles: {profile.preferred_roles}
- Degree: {profile.degree or "not stated"}
- Graduation year: {profile.graduation_year}
- Resume summary/text: {(profile.resume_text or "")[:2000] or "not provided"}

Preferences (ranking only):
- Location: {preferences.location or "any"}
- Work mode: {preferences.work_mode or "any"}
- Min duration (months): {preferences.min_duration_months or "any"}
- Min stipend: {preferences.min_stipend or "any"}
- Domains: {preferences.domains or "any"}

Internships:
{json.dumps(items_for_prompt, ensure_ascii=False)}

Return JSON:
{{
  "rankings": [
    {{
      "id": "string",
      "match_score": 0,
      "matched_skills": ["string"],
      "missing_skills": ["string"],
      "eligibility_fit": "yes|no|unclear",
      "match_rationale": "string"
    }}
  ]
}}
"""
    data = await _call_gemini_json(prompt, temperature=0.1)
    rankings = data.get("rankings", []) if isinstance(data, dict) else []
    return rankings if isinstance(rankings, list) else []


async def suggest_skill_gap_project(
    github_summary: Dict[str, Any],
    top_missing: List[Dict[str, Any]],
    roles_context: List[str],
) -> Dict[str, Any]:
    """Evaluate GitHub repos and generate a targeted mini-project + improvement suggestions."""
    prompt = f"""Based on the student's real GitHub repositories (with README/dependency signals) and the top missing skills across their target internships, provide:
1. A brief evaluation of each inspected GitHub repository ("strengths" = what is good, "improvements" = concrete ways to level it up).
2. A list of top skills/tech stacks to improve.
3. ONE concrete, buildable mini-project that covers the missing skills.

Rules:
- Only reference repos and technologies actually present in github_summary, and missing skills from top_missing.
- Be honest, concise, and constructive.
Return JSON:
{{
  "repo_reviews": [
    {{
      "name": "repo name",
      "detected_stack": ["string"],
      "strengths": "1 sentence on what is good",
      "improvements": "1 sentence on what to improve"
    }}
  ],
  "skills_to_improve": ["string"],
  "suggested_project": {{
    "title": "string",
    "description": "2-3 actionable sentences",
    "skills_covered": ["string"]
  }}
}}

GitHub Summary: {json.dumps(github_summary, ensure_ascii=False)}
Top Missing Skills: {json.dumps(top_missing, ensure_ascii=False)}
Target Roles: {json.dumps(roles_context[:5], ensure_ascii=False)}
"""
    try:
        data = await _call_gemini_json(prompt, temperature=0.2)
        if isinstance(data, dict) and data.get("suggested_project"):
            proj = data.get("suggested_project", {})
            return {
                "repo_reviews": data.get("repo_reviews", []) if isinstance(data.get("repo_reviews"), list) else [],
                "skills_to_improve": [str(s) for s in data.get("skills_to_improve", []) if isinstance(s, str)],
                "suggested_project": {
                    "title": str(proj.get("title", "Targeted Mini-Project")),
                    "description": str(proj.get("description", "")),
                    "skills_covered": [str(s) for s in proj.get("skills_covered", []) if isinstance(s, str)],
                },
            }
    except Exception:
        pass

    missing_names = [m["skill"] for m in top_missing[:3]]
    return {
        "repo_reviews": [],
        "skills_to_improve": missing_names,
        "suggested_project": {
            "title": f"End-to-End {' + '.join(missing_names) or 'Full-Stack'} Mini-Project",
            "description": f"Build a small, documented repository demonstrating {', '.join(missing_names) or 'core role skills'} with tests and a clear README.",
            "skills_covered": missing_names,
        },
    }


async def tailor_resume_truth_locked(
    internship: Dict[str, Any],
    resume_text: str,
    github_repos: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Reorder and sharpen ONLY real user bullets/repos without inventing skills or experience."""
    prompt = f"""You are a truth-locked resume tailor.
STRICT RULES:
1. You may ONLY use facts, projects, experience, and skills explicitly present in the provided Resume Text and GitHub Repositories.
2. NEVER invent new skills, metrics, companies, degrees, or experience.
3. Reorder and sharpen the student's existing bullets so the most relevant ones for the target internship appear first, using truthful phrasing.
4. List which skills from the internship's skills_required are verified in the student's resume/GitHub, and which are NOT present (so the student knows not to claim them).

Target Internship:
- Company: {internship.get("company")}
- Role: {internship.get("role_title")}
- Skills required: {internship.get("skills_required")}
- Eligibility: {internship.get("eligibility")}

Student Resume Text:
{resume_text[:6000] or "Not provided"}

Student GitHub Repositories:
{json.dumps(github_repos[:10], ensure_ascii=False)}

Return JSON:
{{
  "summary_headline": "1-2 sentence truthful summary tailored to this role",
  "tailored_bullets": ["bullet 1", "bullet 2", "..."],
  "highlighted_projects": [{{"name": "string", "relevance_note": "string"}}],
  "verified_skills": ["string"],
  "unverified_or_missing_skills": ["string"],
  "truth_guarantee_note": "Confirmed: all bullets and skills are grounded strictly in your provided resume and public GitHub."
}}
"""
    data = await _call_gemini_json(prompt, temperature=0.1)
    if isinstance(data, dict):
        return data
    return {
        "summary_headline": "Could not tailor resume.",
        "tailored_bullets": [],
        "highlighted_projects": [],
        "verified_skills": [],
        "unverified_or_missing_skills": internship.get("skills_required", []),
        "truth_guarantee_note": "Confirmed: no unverified skills added.",
    }
