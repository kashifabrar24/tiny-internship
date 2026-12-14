from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, model_validator


SearchMode = Literal["discover", "target", "hybrid"]
SourceType = Literal["official_career_site", "employer_ats", "job_platform", "other"]
InternshipStatus = Literal["open", "closed", "unverified"]
JobState = Literal["running", "done", "failed"]
JobStage = Literal["queued", "discovery", "extraction", "verification", "ranking", "done"]
FailureReason = Literal[
    "timeout",
    "blocked",
    "captcha_or_login_wall",
    "skipped_login_wall",
    "http_error",
    "extraction_failed",
]


class StudentProfile(BaseModel):
    skills: List[str] = Field(default_factory=list)
    preferred_roles: List[str] = Field(default_factory=list)
    degree: str = ""
    graduation_year: int = 2028
    github_username: Optional[str] = None
    resume_text: Optional[str] = None


class SearchPreferences(BaseModel):
    location: Optional[str] = None
    work_mode: Optional[str] = None
    min_duration_months: Optional[int] = None
    min_stipend: Optional[str] = None
    domains: List[str] = Field(default_factory=list)


class SearchRequest(BaseModel):
    search_mode: SearchMode = "hybrid"
    profile: StudentProfile
    target_companies: List[str] = Field(default_factory=list)
    preferences: SearchPreferences = Field(default_factory=SearchPreferences)
    max_results: int = Field(default=10, ge=1, le=25)

    @model_validator(mode="after")
    def validate_target_companies(self) -> "SearchRequest":
        cleaned = [c.strip() for c in self.target_companies if c and c.strip()]
        self.target_companies = cleaned
        if self.search_mode in ("target", "hybrid") and not self.target_companies:
            raise ValueError(
                f"target_companies is required when search_mode is '{self.search_mode}'."
            )
        return self


class JobEvent(BaseModel):
    t: str
    msg: str


class JobProgress(BaseModel):
    done: int = 0
    total: int = 0


class TinyFishCallCounts(BaseModel):
    search: int = 0
    fetch: int = 0
    agent: int = 0


class SourceCoverage(BaseModel):
    checked: int = 0
    extracted: int = 0
    by_source_type: Dict[str, int] = Field(default_factory=dict)
    calls: TinyFishCallCounts = Field(default_factory=TinyFishCallCounts)


class FailedSource(BaseModel):
    url: str
    domain: str
    reason: FailureReason
    detail: str = ""


class Internship(BaseModel):
    id: str
    search_mode: SearchMode
    company: str = "not stated"
    role_title: str = "not stated"
    source_type: SourceType = "other"
    source_url: str
    source_domain: str
    location: str = "not stated"
    work_mode: str = "not stated"
    duration: str = "not stated"
    stipend: str = "not stated"
    eligibility: str = "not stated"
    skills_required: List[str] = Field(default_factory=list)
    deadline: str = "not stated"
    posted_date: str = "not stated"
    apply_url: str
    preferred_source: str
    all_source_urls: List[str] = Field(default_factory=list)
    retrieved_at: str
    match_score: Optional[int] = None
    matched_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    match_rationale: str = "Pending ranking."
    status: InternshipStatus = "unverified"
    confidence: float = 0.0


class JobStatusResponse(BaseModel):
    job_id: str
    state: JobState
    stage: JobStage
    progress: JobProgress = Field(default_factory=JobProgress)
    events: List[JobEvent] = Field(default_factory=list)
    results: List[Internship] = Field(default_factory=list)
    source_coverage: SourceCoverage = Field(default_factory=SourceCoverage)
    failed_sources: List[FailedSource] = Field(default_factory=list)
    error: Optional[str] = None


class SkillGapRequest(BaseModel):
    job_id: str
    github_username: Optional[str] = None
    resume_text: Optional[str] = None


class TailorResumeRequest(BaseModel):
    job_id: str
    internship_id: str
    resume_text: Optional[str] = None
    github_username: Optional[str] = None


class CalendarCheckRequest(BaseModel):
    job_id: str
    use_vit_preset: bool = True
    ics_content: Optional[str] = None
    ical_url: Optional[str] = None
