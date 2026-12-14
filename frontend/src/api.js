export async function startSearch(payload) {
  const res = await fetch('/api/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail?.[0]?.msg || err.detail || `Search failed (${res.status})`)
  }
  return res.json()
}

export async function getJobStatus(jobId) {
  const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`)
  if (!res.ok) {
    throw new Error(`Failed to fetch job status (${res.status})`)
  }
  return res.json()
}

export async function analyzeSkillGap(payload) {
  const res = await fetch('/api/skill-gap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `Skill gap failed (${res.status})`)
  }
  return res.json()
}

export async function tailorResume(payload) {
  const res = await fetch('/api/tailor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `Tailor failed (${res.status})`)
  }
  return res.json()
}

export async function checkCalendar(payload) {
  const res = await fetch('/api/calendar-check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `Calendar check failed (${res.status})`)
  }
  return res.json()
}

export async function parsePdf(file) {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/parse-pdf', {
    method: 'POST',
    body: fd,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `PDF parse failed (${res.status})`)
  }
  return res.json()
}
