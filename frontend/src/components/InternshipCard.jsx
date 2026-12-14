import { downloadDeadlineIcs, googleCalendarPrepUrl } from '../utils/icsUtils'

export default function InternshipCard({ item, calendarInfo, nextPrepDate, onTailor }) {
  const statusStyles = {
    open: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    closed: 'bg-red-100 text-red-800 border-red-300',
    unverified: 'bg-amber-100 text-amber-800 border-amber-300',
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">{item.role_title}</h3>
            <span className="text-sm font-medium text-slate-600">@ {item.company}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
              {item.source_type}
            </span>
            <span className="font-mono">{item.source_domain}</span>
            <span>•</span>
            <span>Retrieved: {item.retrieved_at ? new Date(item.retrieved_at).toLocaleString() : 'not stated'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded border px-2 py-0.5 text-xs font-semibold ${
              statusStyles[item.status] || statusStyles.unverified
            }`}
          >
            {item.status.toUpperCase()} ({Math.round((item.confidence || 0) * 100)}% conf)
          </span>

          {calendarInfo && (
            <span
              title={calendarInfo.note}
              className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                calendarInfo.status === 'Exam Clash'
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-700'
              }`}
            >
              {calendarInfo.status}
            </span>
          )}

          <span className="rounded bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
            Match: {item.match_score ?? '—'}/100
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 rounded bg-slate-50 p-2.5 text-xs">
        <div>
          <span className="text-slate-500 block">Location</span>
          <span className="font-medium text-slate-800">{item.location}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Work Mode</span>
          <span className="font-medium text-slate-800">{item.work_mode}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Duration</span>
          <span className="font-medium text-slate-800">{item.duration}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Stipend</span>
          <span className="font-medium text-slate-800">{item.stipend}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Deadline</span>
          <span className="font-medium text-slate-800">{item.deadline}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Mode</span>
          <span className="font-medium text-slate-800">{item.search_mode}</span>
        </div>
      </div>

      <div className="text-xs text-slate-700">
        <span className="font-semibold">Eligibility:</span> {item.eligibility}
      </div>

      <div className="text-xs text-slate-700 bg-blue-50/60 border border-blue-100 rounded p-2">
        <span className="font-semibold text-slate-900">Match Rationale:</span> {item.match_rationale}
      </div>

      <div className="flex flex-wrap gap-1.5 items-center text-xs">
        {(item.matched_skills || []).map((s) => (
          <span key={`m-${s}`} className="rounded bg-emerald-100 text-emerald-800 px-2 py-0.5 font-medium">
            ✓ {s}
          </span>
        ))}
        {(item.missing_skills || []).map((s) => (
          <span key={`x-${s}`} className="rounded bg-amber-100 text-amber-800 px-2 py-0.5 font-medium">
            Missing: {s}
          </span>
        ))}
        {(item.skills_required || [])
          .filter(
            (s) =>
              !(item.matched_skills || []).includes(s) && !(item.missing_skills || []).includes(s)
          )
          .map((s) => (
            <span key={`r-${s}`} className="rounded bg-slate-100 text-slate-700 px-2 py-0.5">
              {s}
            </span>
          ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-500">
          <span>Sources ({(item.all_source_urls || []).length}):</span>
          {(item.all_source_urls || []).map((u, idx) => (
            <a
              key={idx}
              href={u}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline truncate max-w-[200px]"
            >
              {u}
            </a>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => downloadDeadlineIcs(item)}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            .ics Deadline
          </button>
          <a
            href={googleCalendarPrepUrl(item, nextPrepDate)}
            target="_blank"
            rel="noreferrer"
            className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            + Prep Block
          </a>
          <button
            type="button"
            onClick={() => onTailor(item)}
            className="rounded border border-indigo-300 bg-indigo-50 px-2.5 py-1 font-medium text-indigo-800 hover:bg-indigo-100"
          >
            Tailor Resume
          </button>
          <a
            href={item.apply_url}
            target="_blank"
            rel="noreferrer"
            className="rounded bg-slate-900 px-3 py-1 font-semibold text-white hover:bg-slate-800"
          >
            Apply ↗
          </a>
        </div>
      </div>
    </div>
  )
}
