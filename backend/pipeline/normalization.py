from __future__ import annotations

import re
from typing import Dict, List

from models import SourceType
from pipeline.discovery import AUTHORITY_RANK
from pipeline.extraction import ExtractedRecord


def _norm_key(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (value or "").lower()).strip()


def normalize_location(loc: str) -> str:
    val = (loc or "").strip()
    if not val or val.lower() == "not stated":
        return "not stated"
    lower = val.lower()
    if lower in ("bengaluru", "bangalore", "bangalore, india", "bengaluru, india"):
        return "Bengaluru, India"
    if lower in ("hyderabad", "hyderabad, india"):
        return "Hyderabad, India"
    if lower in ("mumbai", "mumbai, india"):
        return "Mumbai, India"
    if lower in ("pune", "pune, india"):
        return "Pune, India"
    if lower in ("chennai", "chennai, india"):
        return "Chennai, India"
    if lower in ("remote", "anywhere", "work from home"):
        return "Remote"
    return val


def normalize_and_deduplicate(records: List[ExtractedRecord]) -> List[ExtractedRecord]:
    """Stage 4: Normalize locations and merge cross-posted duplicates while keeping all_source_urls."""
    merged: Dict[str, ExtractedRecord] = {}

    for rec in records:
        item = rec.internship
        item.location = normalize_location(item.location)
        key = f"{_norm_key(item.company)}|{_norm_key(item.role_title)}|{_norm_key(item.location)}"

        if key not in merged:
            merged[key] = rec
            continue

        existing_rec = merged[key]
        existing = existing_rec.internship

        for url in item.all_source_urls:
            if url not in existing.all_source_urls:
                existing.all_source_urls.append(url)

        # Prefer more authoritative source
        new_rank = AUTHORITY_RANK.get(item.source_type, 1)
        old_rank = AUTHORITY_RANK.get(existing.source_type, 1)
        if new_rank > old_rank:
            existing.preferred_source = item.source_url
            existing.source_url = item.source_url
            existing.source_domain = item.source_domain
            existing.source_type = item.source_type
            if item.apply_url != item.source_url:
                existing.apply_url = item.apply_url

        # Fill missing fields from duplicate if existing was "not stated"
        for field in ("stipend", "duration", "eligibility", "deadline", "posted_date", "work_mode"):
            if getattr(existing, field) == "not stated" and getattr(item, field) != "not stated":
                setattr(existing, field, getattr(item, field))

        for s in item.skills_required:
            if s not in existing.skills_required:
                existing.skills_required.append(s)

    return list(merged.values())
