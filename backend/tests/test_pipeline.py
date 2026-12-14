import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from main import app
from models import FailedSource, Internship, SearchRequest, StudentProfile
from pipeline.discovery import classify_source_type, run_discovery
from pipeline.extraction import (
    ExtractedRecord,
    ground_apply_url,
    ground_deadline,
    ground_eligibility,
    ground_numeric_field,
)
from pipeline.normalization import normalize_and_deduplicate
from pipeline.verification import verify_internships
from services.calendar_service import check_calendar_clashes


client = TestClient(app)


def test_validation_requires_target_companies_for_target_and_hybrid():
    r1 = client.post(
        "/api/search",
        json={
            "search_mode": "target",
            "profile": {"skills": ["Python"], "preferred_roles": ["SWE Intern"], "degree": "B.Tech", "graduation_year": 2028},
            "target_companies": [],
        },
    )
    assert r1.status_code == 422

    r2 = client.post(
        "/api/search",
        json={
            "search_mode": "hybrid",
            "profile": {"skills": ["Python"], "preferred_roles": ["SWE Intern"], "degree": "B.Tech", "graduation_year": 2028},
            "target_companies": [],
        },
    )
    assert r2.status_code == 422


def test_grounding_functions():
    page = "We are hiring a Summer Intern in Bengaluru. Stipend: INR 45,000/month for 6 months. Open to B.Tech CSE 2027/2028 graduates. Apply by 2026-05-15 at https://boards.greenhouse.io/acme/jobs/123."
    assert ground_eligibility("Open to B.Tech CSE 2027/2028 graduates.", page) == "Open to B.Tech CSE 2027/2028 graduates."
    assert ground_eligibility("Must have 3.9 GPA", page) == "not stated"

    assert ground_numeric_field("INR 45,000/month", page) == "INR 45,000/month"
    assert ground_numeric_field("INR 99,000/month", page) == "not stated"

    assert ground_numeric_field("6 months", page) == "6 months"
    assert ground_numeric_field("12 months", page) == "not stated"

    assert ground_deadline("2026-05-15", page) == "2026-05-15"
    assert ground_deadline("2029-01-01", page) == "not stated"
    assert ground_deadline("rolling", "Applications reviewed on a rolling basis.") == "rolling"

    url, found = ground_apply_url("https://boards.greenhouse.io/acme/jobs/123", page, "https://example.com")
    assert found is True
    assert url == "https://boards.greenhouse.io/acme/jobs/123"


def test_normalization_merges_duplicates_and_prefers_ats():
    r1 = ExtractedRecord(
        internship=Internship(
            id="1",
            search_mode="hybrid",
            company="Acme AI",
            role_title="ML Intern",
            source_type="job_platform",
            source_url="https://unstop.com/acme-ml",
            source_domain="unstop.com",
            location="Bangalore",
            apply_url="https://unstop.com/acme-ml",
            preferred_source="https://unstop.com/acme-ml",
            all_source_urls=["https://unstop.com/acme-ml"],
            retrieved_at="2026-12-14T00:00:00Z",
        ),
        page_text="ML Intern at Acme AI",
        explicit_apply_found=False,
    )
    r2 = ExtractedRecord(
        internship=Internship(
            id="2",
            search_mode="hybrid",
            company="Acme AI",
            role_title="ML Intern",
            source_type="employer_ats",
            source_url="https://boards.greenhouse.io/acme/jobs/9",
            source_domain="boards.greenhouse.io",
            location="Bengaluru",
            stipend="50000",
            apply_url="https://boards.greenhouse.io/acme/jobs/9#app",
            preferred_source="https://boards.greenhouse.io/acme/jobs/9",
            all_source_urls=["https://boards.greenhouse.io/acme/jobs/9"],
            retrieved_at="2026-12-14T00:00:01Z",
        ),
        page_text="ML Intern at Acme AI",
        explicit_apply_found=True,
    )
    merged = normalize_and_deduplicate([r1, r2])
    assert len(merged) == 1
    m = merged[0].internship
    assert m.source_type == "employer_ats"
    assert m.preferred_source == "https://boards.greenhouse.io/acme/jobs/9"
    assert len(m.all_source_urls) == 2
    assert m.stipend == "50000"
    assert m.location == "Bengaluru, India"


@pytest.mark.asyncio
async def test_discovery_skips_linkedin():
    req = SearchRequest(
        search_mode="target",
        profile=StudentProfile(skills=["Python"], preferred_roles=["SWE"], degree="B.Tech", graduation_year=2028),
        target_companies=["https://www.linkedin.com/jobs/view/123"],
    )
    failed: list[FailedSource] = []
    calls = {"search": 0, "fetch": 0, "agent": 0}
    cands = await run_discovery(req, calls, failed, lambda _: None)
    assert cands == []
    assert len(failed) == 1
    assert failed[0].reason == "skipped_login_wall"


@pytest.mark.asyncio
async def test_verification_detects_closed_signals():
    rec = ExtractedRecord(
        internship=Internship(
            id="1",
            search_mode="discover",
            company="TestCo",
            role_title="SWE Intern",
            source_type="employer_ats",
            source_url="https://boards.greenhouse.io/testco/1",
            source_domain="boards.greenhouse.io",
            apply_url="https://boards.greenhouse.io/testco/1",
            preferred_source="https://boards.greenhouse.io/testco/1",
            all_source_urls=["https://boards.greenhouse.io/testco/1"],
            retrieved_at="2026-12-14T00:00:00Z",
        ),
        page_text="Sorry, this role is no longer accepting applications.",
        explicit_apply_found=True,
    )
    await verify_internships([rec], {"fetch": 0}, lambda _: None)
    assert rec.internship.status == "closed"
    assert 0.0 <= rec.internship.confidence <= 1.0


@pytest.mark.asyncio
async def test_calendar_clash_detection():
    item_clash = Internship(
        id="i1",
        search_mode="discover",
        company="TestCo",
        role_title="Intern",
        source_type="employer_ats",
        source_url="https://boards.greenhouse.io/testco/1",
        source_domain="boards.greenhouse.io",
        deadline="2027-02-17",
        apply_url="https://boards.greenhouse.io/testco/1",
        preferred_source="https://boards.greenhouse.io/testco/1",
        all_source_urls=["https://boards.greenhouse.io/testco/1"],
        retrieved_at="2026-12-14T00:00:00Z",
    )
    res = await check_calendar_clashes([item_clash], use_vit_preset=True)
    assert res["per_internship"]["i1"]["status"] == "Exam Clash"
