from __future__ import annotations

import re
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

import httpx

from models import Internship


VIT_ACADEMIC_EVENTS_2026_27: List[Dict[str, str]] = [
    {"summary": "VIT Winter Semester CAT-1 Exams", "start": "2027-02-15", "end": "2027-02-21"},
    {"summary": "VIT Winter Semester CAT-2 Exams", "start": "2027-03-29", "end": "2027-04-04"},
    {"summary": "VIT Winter Semester FAT Exams", "start": "2027-05-03", "end": "2027-05-16"},
    {"summary": "VIT Fall Semester CAT-1 Exams", "start": "2026-09-07", "end": "2026-09-13"},
    {"summary": "VIT Fall Semester CAT-2 Exams", "start": "2026-10-19", "end": "2026-10-25"},
    {"summary": "VIT Fall Semester FAT Exams", "start": "2026-12-01", "end": "2026-12-18"},
]


def _parse_ics_date(val: str) -> Optional[date]:
    digits = re.sub(r"[^0-9]", "", val or "")
    if len(digits) >= 8:
        try:
            return datetime.strptime(digits[:8], "%Y%m%d").date()
        except ValueError:
            return None
    return None


def parse_ics_events(ics_content: str) -> List[Dict[str, str]]:
    events: List[Dict[str, str]] = []
    blocks = re.split(r"BEGIN:VEVENT", ics_content or "", flags=re.IGNORECASE)
    for block in blocks[1:]:
        end_idx = block.upper().find("END:VEVENT")
        body = block[:end_idx] if end_idx != -1 else block
        summary = "Calendar Event"
        dtstart: Optional[date] = None
        dtend: Optional[date] = None
        for line in body.splitlines():
            line = line.strip()
            if line.upper().startswith("SUMMARY"):
                parts = line.split(":", 1)
                if len(parts) == 2 and parts[1].strip():
                    summary = parts[1].strip()
            elif line.upper().startswith("DTSTART"):
                parts = line.split(":", 1)
                if len(parts) == 2:
                    dtstart = _parse_ics_date(parts[1])
            elif line.upper().startswith("DTEND"):
                parts = line.split(":", 1)
                if len(parts) == 2:
                    dtend = _parse_ics_date(parts[1])
        if dtstart:
            if not dtend or dtend < dtstart:
                dtend = dtstart
            events.append(
                {
                    "summary": summary,
                    "start": dtstart.isoformat(),
                    "end": dtend.isoformat(),
                }
            )
    return events


def _parse_duration_days(duration_str: str) -> int:
    s = (duration_str or "").lower()
    m = re.search(r"(\d+)\s*(month|mo|week|wk)", s)
    if not m:
        return 0
    num = int(m.group(1))
    unit = m.group(2)
    if unit.startswith("w"):
        return num * 7
    return num * 30


async def fetch_ical_url(ical_url: str) -> str:
    url = (ical_url or "").strip()
    if not url.startswith("https://"):
        raise ValueError("Google Calendar iCal URL must start with https://")
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url)
        resp.raise_for_status()
        return resp.text


async def check_calendar_clashes(
    results: List[Internship],
    use_vit_preset: bool = True,
    ics_content: Optional[str] = None,
    ical_url: Optional[str] = None,
) -> Dict[str, Any]:
    events: List[Dict[str, str]] = []
    if use_vit_preset:
        events.extend(VIT_ACADEMIC_EVENTS_2026_27)
    if ics_content and ics_content.strip():
        events.extend(parse_ics_events(ics_content))
    if ical_url and ical_url.strip():
        remote_ics = await fetch_ical_url(ical_url)
        events.extend(parse_ics_events(remote_ics))

    parsed_events: List[Tuple[str, date, date]] = []
    for ev in events:
        try:
            s = date.fromisoformat(ev["start"])
            e = date.fromisoformat(ev["end"])
            parsed_events.append((ev["summary"], s, e))
        except ValueError:
            continue

    today = date.today()
    next_free = today
    for offset in range(0, 60):
        cand = today + timedelta(days=offset)
        if not any(s <= cand <= e for _, s, e in parsed_events):
            next_free = cand
            break

    per_internship: Dict[str, Dict[str, Any]] = {}
    for item in results:
        dl = (item.deadline or "").strip()
        dur_days = _parse_duration_days(item.duration)
        clashes: List[Dict[str, str]] = []

        if re.match(r"^\d{4}-\d{2}-\d{2}$", dl):
            dl_date = date.fromisoformat(dl)
            window_end = dl_date + timedelta(days=dur_days) if dur_days > 0 else dl_date
            for name, s, e in parsed_events:
                if s <= window_end and e >= dl_date:
                    clashes.append({"summary": name, "start": s.isoformat(), "end": e.isoformat()})
            note = (
                f"Overlaps with {clashes[0]['summary']}."
                if clashes
                else f"Clear of scheduled events from {dl}" + (f" (+{dur_days}d duration)." if dur_days else ".")
            )
        elif dur_days > 0:
            window_end = today + timedelta(days=dur_days)
            for name, s, e in parsed_events:
                if s <= window_end and e >= today:
                    clashes.append({"summary": name, "start": s.isoformat(), "end": e.isoformat()})
            note = (
                f"During next {dur_days}d internship window: {clashes[0]['summary']}."
                if clashes
                else f"Next {dur_days}d window clear of scheduled events."
            )
        else:
            note = "No fixed deadline or duration to clash with scheduled events."

        per_internship[item.id] = {
            "status": "Exam Clash" if clashes else "Calendar Clear",
            "clashes": clashes[:4],
            "note": note,
        }

    return {
        "events_loaded": len(parsed_events),
        "next_free_prep_date": next_free.isoformat(),
        "per_internship": per_internship,
    }
