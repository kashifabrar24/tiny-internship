const PDF_20_FIELDS = [
  'search_mode',
  'company',
  'role_title',
  'source_type',
  'source_url',
  'location',
  'work_mode',
  'duration',
  'stipend',
  'eligibility',
  'skills_required',
  'deadline',
  'apply_url',
  'preferred_source',
  'all_source_urls',
  'retrieved_at',
  'match_score',
  'match_rationale',
  'status',
  'confidence',
]

function pick20Fields(item) {
  const out = {}
  for (const key of PDF_20_FIELDS) {
    out[key] = item[key] ?? 'not stated'
  }
  return out
}

export function exportJSON(results) {
  const rows = results.map(pick20Fields)
  const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' })
  triggerDownload(blob, `internships-${new Date().toISOString().slice(0, 10)}.json`)
}

function escapeCsvCell(val) {
  const s = String(val ?? '')
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function exportCSV(results) {
  const header = PDF_20_FIELDS.join(',')
  const lines = results.map((item) => {
    const row = pick20Fields(item)
    return PDF_20_FIELDS.map((key) => {
      const val = row[key]
      if (Array.isArray(val)) {
        return escapeCsvCell(val.join(' | '))
      }
      return escapeCsvCell(val)
    }).join(',')
  })
  const csv = [header, ...lines].join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, `internships-${new Date().toISOString().slice(0, 10)}.csv`)
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
