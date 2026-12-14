import { useState } from 'react'
import { downloadDeadlineIcs, googleCalendarPrepUrl } from '../utils/icsUtils'

function getScoreStyle(score) {
  if (score == null) {
    return { ring: 'border-[#7D93A5]/30 bg-[#F2F6FA] text-[#4A6275]' }
  }
  if (score >= 70) {
    return { ring: 'border-[#1F9D6B]/35 bg-[#E6F6EF] text-[#1F9D6B]' }
  }
  if (score >= 45) {
    return { ring: 'border-[#C77A12]/35 bg-[#FDF1DD] text-[#C77A12]' }
  }
  return { ring: 'border-[#C9453F]/35 bg-[#FCEAE9] text-[#C9453F]' }
}

export default function InternshipCard({ item, calendarInfo, nextPrepDate, onTailor, index = 0 }) {
  const [sourcesOpen, setSourcesOpen] = useState(false)

  const statusStyles = {
    open: 'badge-success',
    closed: 'badge-danger',
    unverified: 'badge-warning',
  }

  const scoreStyle = getScoreStyle(item.match_score)
  const hasRealDeadline = /^\d{4}-\d{2}-\d{2}$/.test(item.deadline || '')
  const allSources = item.all_source_urls || []

  return (
    <article
      className="scout-card scout-card-lift p-5 sm:p-6 fade-up"
      style={{ '--d': `${Math.min(index, 6) * 0.07}s` }}
    >
      <div className="flex flex-col sm:flex-row gap-5">
        <div className="flex sm:flex-col items-center sm:justify-start gap-3 sm:gap-1.5 shrink-0">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full border-4 text-lg font-bold ${scoreStyle.ring}`}
            title="Match score"
          >
            {item.match_score ?? '—'}
          </div>
          <div className="text-center">
            <div className="text-[11px] font-semibold text-[#7D93A5] uppercase tracking-wide">
              Match
            </div>
            <div className="text-xs font-medium text-[#4A6275]">
              {Math.round((item.confidence || 0) * 100)}% conf
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-[#0B1B24] leading-snug">
                {item.role_title}
              </h3>
              <p className="text-sm font-medium text-[#4A6275] mt-0.5">{item.company}</p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`scout-pill capitalize ${statusStyles[item.status] || 'badge-warning'}`}>
                {item.status}
              </span>
              <span className="scout-pill badge-primary">{item.source_type}</span>
              <span className="scout-pill badge-neutral capitalize">{item.work_mode}</span>
              {item.search_mode && (
                <span className="scout-pill badge-neutral capitalize">{item.search_mode}</span>
              )}
              {calendarInfo && (
                <span
                  title={calendarInfo.note}
                  className={`scout-pill ${
                    calendarInfo.status === 'Exam Clash' ? 'badge-danger' : 'badge-success'
                  }`}
                >
                  {calendarInfo.status}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 scout-panel p-3 text-xs">
            <div className="flex items-start gap-2">
              <svg className="h-4 w-4 shrink-0 text-[#7D93A5] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <div>
                <span className="block text-[#7D93A5]">Location</span>
                <span className="font-semibold text-[#0B1B24]">{item.location}</span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <svg className="h-4 w-4 shrink-0 text-[#7D93A5] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <span className="block text-[#7D93A5]">Duration</span>
                <span className="font-semibold text-[#0B1B24]">{item.duration}</span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <svg className="h-4 w-4 shrink-0 text-[#7D93A5] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 10v-1m0-10c-1.11 0-2.08.402-2.599 1M12 16c1.11 0 2.08-.402 2.599-1" />
              </svg>
              <div>
                <span className="block text-[#7D93A5]">Stipend</span>
                <span className="font-semibold text-[#0B1B24]">{item.stipend}</span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <svg className="h-4 w-4 shrink-0 text-[#7D93A5] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <div>
                <span className="block text-[#7D93A5]">Deadline</span>
                <span className="font-semibold text-[#0B1B24]">{item.deadline}</span>
              </div>
            </div>

            <div className="flex items-start gap-2 col-span-2 sm:col-span-1">
              <svg className="h-4 w-4 shrink-0 text-[#7D93A5] mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <span className="block text-[#7D93A5]">Eligibility</span>
                <span className="font-semibold text-[#0B1B24]">{item.eligibility}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 items-center">
            {(item.matched_skills || []).map((s) => (
              <span key={`m-${s}`} className="scout-pill badge-success">
                ✓ {s}
              </span>
            ))}
            {(item.missing_skills || []).map((s) => (
              <span key={`x-${s}`} className="scout-pill badge-warning">
                Missing: {s}
              </span>
            ))}
            {(item.skills_required || [])
              .filter(
                (s) =>
                  !(item.matched_skills || []).includes(s) && !(item.missing_skills || []).includes(s)
              )
              .map((s) => (
                <span key={`r-${s}`} className="scout-pill badge-neutral">
                  {s}
                </span>
              ))}
          </div>

          <p className="text-sm leading-relaxed text-[#4A6275]">{item.match_rationale}</p>

          <div className="space-y-2 pt-2 border-t border-[rgba(11,27,36,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7D93A5]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[#4A6275]">{item.source_domain}</span>
                <span>·</span>
                <span>
                  Retrieved{' '}
                  {item.retrieved_at ? new Date(item.retrieved_at).toLocaleString() : 'not stated'}
                </span>
              </div>

              {allSources.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSourcesOpen((v) => !v)}
                  className="font-medium text-[#2F7FB5] hover:underline cursor-pointer"
                >
                  {sourcesOpen ? 'Hide sources' : `View ${allSources.length} source(s)`}
                </button>
              )}
            </div>

            {sourcesOpen && allSources.length > 0 && (
              <ul className="scout-panel p-3 space-y-1 text-xs">
                {allSources.map((u, idx) => (
                  <li key={idx} className="truncate">
                    <a
                      href={u}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#2F7FB5] hover:underline"
                    >
                      {u}
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1 no-print">
              {hasRealDeadline && (
                <button
                  type="button"
                  onClick={() => downloadDeadlineIcs(item)}
                  className="btn-secondary !py-1.5 !px-3.5 !text-xs"
                >
                  Add deadline (.ics)
                </button>
              )}
              <a
                href={googleCalendarPrepUrl(item, nextPrepDate)}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary !py-1.5 !px-3.5 !text-xs"
              >
                + Prep Block
              </a>
              <button
                type="button"
                onClick={() => onTailor(item)}
                className="btn-soft !py-1.5 !px-3.5 !text-xs"
              >
                Tailor resume
              </button>
              <a
                href={item.apply_url}
                target="_blank"
                rel="noreferrer"
                className="btn-primary !py-1.5 !px-4 !text-xs"
              >
                Apply ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}
