from __future__ import annotations

import re
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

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


def check_calendar_clashes(
    results: List[Internship],
    use_vit_preset: bool = True,
    ics_content: Optional[str] = None,
) -> Dict[str, Any]:
    events: List[Dict[str, str]] = []
    if use_vit_preset:
        events.extend(VIT_ACADEMIC_EVENTS_2026_27)
    if ics_content and ics_content.strip():
        events.extend(parse_ics_events(ics_content))

    parsed_events: List[Tuple[str, date, date]] = []
    for ev in events:
        try:
            s = date.fromisoformat(ev["start"])
            e = date.fromisoformat(ev["end"])
            parsed_events.append((ev["summary"], s, e))
        except ValueError:
            continue

    # Find next free 45-min prep slot (date not inside any exam window)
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
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", dl):
            per_internship[item.id] = {
                "status": "Calendar Clear",
                "clashes": [],
                "note": "No fixed deadline date to clash with exams." if dl == "rolling" else "Deadline not stated.",
            }
            continue

        dl_date = date.fromisoformat(dl)
        clashes = [
            {"summary": name, "start": s.isoformat(), "end": e.isoformat()}
            for name, s, e in parsed_events
            if s <= dl_date <= e
        ]
        if clashes:
            per_internship[item.id] = {
                "status": "Exam Clash",
                "clashes": clashes,
                "note": f"Deadline ({dl}) falls during {clashes[0]['summary']}.",
            }
        else:
            per_internship[item.id] = {
                "status": "Calendar Clear",
                "clashes": [],
                "note": f"Deadline ({dl}) does not overlap with scheduled exams.",
            }

    return {
        "events_loaded": len(parsed_events),
        "next_free_prep_date": next_free.isoformat(),
        "per_internship": per_internship,
    }
