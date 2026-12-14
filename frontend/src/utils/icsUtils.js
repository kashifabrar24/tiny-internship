export function downloadDeadlineIcs(internship) {
  const rawDate = /^\d{4}-\d{2}-\d{2}$/.test(internship.deadline || '')
    ? internship.deadline.replace(/-/g, '')
    : new Date().toISOString().slice(0, 10).replace(/-/g, '')

  const summary = `Apply: ${internship.company} - ${internship.role_title}`
  const desc = `Official link: ${internship.apply_url}\\nSource: ${internship.source_url}\\nRetrieved: ${internship.retrieved_at}`

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//InternScout//EN',
    'BEGIN:VEVENT',
    `UID:${internship.id}-${rawDate}@internscout`,
    `DTSTART;VALUE=DATE:${rawDate}`,
    `DTEND;VALUE=DATE:${rawDate}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${(internship.company || 'internship').replace(/[^a-z0-9]/gi, '_')}-deadline.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function googleCalendarPrepUrl(internship, prepDateIso) {
  const d = (prepDateIso || new Date().toISOString().slice(0, 10)).replace(/-/g, '')
  const start = `${d}T100000Z`
  const end = `${d}T104500Z`
  const text = encodeURIComponent(`Prep & Apply: ${internship.company} (${internship.role_title})`)
  const details = encodeURIComponent(
    `Confirm on official page before applying: ${internship.apply_url}\nMatched skills: ${(internship.matched_skills || []).join(', ')}`
  )
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${start}/${end}&details=${details}`
}

export function downloadAllDeadlinesIcs(results) {
  const withDates = (results || []).filter((item) =>
    /^\d{4}-\d{2}-\d{2}$/.test(item.deadline || '')
  )
  const targetList = withDates.length > 0 ? withDates : results || []
  if (targetList.length === 0) return

  const events = targetList.map((internship) => {
    const rawDate = /^\d{4}-\d{2}-\d{2}$/.test(internship.deadline || '')
      ? internship.deadline.replace(/-/g, '')
      : new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const summary = `Apply: ${internship.company} - ${internship.role_title}`
    const desc = `Official link: ${internship.apply_url}\\nSource: ${internship.source_url}\\nRetrieved: ${internship.retrieved_at}`
    return [
      'BEGIN:VEVENT',
      `UID:${internship.id}-${rawDate}@internscout`,
      `DTSTART;VALUE=DATE:${rawDate}`,
      `DTEND;VALUE=DATE:${rawDate}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT',
    ].join('\r\n')
  })

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//InternScout//EN',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `internships-deadlines-${new Date().toISOString().slice(0, 10)}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
