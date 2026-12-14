const STAGES = [
  { key: 'discovery', label: 'Discovery', detail: 'Locating live ATS boards and career pages' },
  { key: 'extraction', label: 'Extraction', detail: 'Reading role details, skills, and deadlines' },
  { key: 'verification', label: 'Verification', detail: 'Checking whether postings are still open' },
  { key: 'ranking', label: 'Ranking', detail: 'Scoring matches against your profile' },
]

function resolveStageIndex(stage, state) {
  if (state === 'done') return STAGES.length
  const s = (stage || '').toLowerCase()
  const idx = STAGES.findIndex((st) => s.includes(st.key))
  return idx >= 0 ? idx : 0
}

export default function ProgressPanel({ job }) {
  if (!job) return null

  const { state, stage, progress, events, error } = job
  const pct = progress?.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0
  const activeIdx = resolveStageIndex(stage, state)

  return (
    <div className="scout-card p-6 space-y-5 no-print fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              state === 'running'
                ? 'bg-[#2F7FB5] animate-pulse'
                : state === 'done'
                ? 'bg-[#1F9D6B]'
                : 'bg-[#C9453F]'
            }`}
          />
          <h3 className="text-base font-semibold text-[#0B1B24]">
            {state === 'running'
              ? 'Live search in progress'
              : state === 'done'
              ? 'Search complete'
              : 'Search ended with an issue'}
          </h3>
          <span
            className={`scout-pill ${
              state === 'done'
                ? 'badge-success'
                : state === 'failed'
                ? 'badge-danger'
                : 'badge-primary'
            }`}
          >
            {state} • {stage}
          </span>
        </div>

        <span className="text-xs font-medium text-[#7D93A5]">
          Processed {progress?.done ?? 0} / {progress?.total ?? 0} candidates ({pct}%)
        </span>
      </div>

      {progress?.total > 0 && (
        <div className="h-2 w-full rounded-full bg-[#E3F0FA] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#2F7FB5] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      {error && (
        <div className="rounded-[14px] border border-[#C9453F]/25 bg-[#FCEAE9] px-4 py-3 text-xs font-medium text-[#C9453F]">
          Error: {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <ol className="lg:col-span-5 space-y-3">
          {STAGES.map((st, idx) => {
            const isDone = state === 'done' || idx < activeIdx
            const isActive = state === 'running' && idx === activeIdx

            return (
              <li key={st.key} className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    isDone
                      ? 'bg-[#E6F6EF] text-[#1F9D6B]'
                      : isActive
                      ? 'bg-[#E3F0FA] text-[#2F7FB5] ring-2 ring-[#2F7FB5]/30'
                      : 'bg-[#F2F6FA] text-[#7D93A5]'
                  }`}
                >
                  {isDone ? (
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    idx + 1
                  )}
                </div>
                <div>
                  <div
                    className={`text-sm font-semibold ${
                      isDone || isActive ? 'text-[#0B1B24]' : 'text-[#7D93A5]'
                    }`}
                  >
                    {st.label}
                  </div>
                  <div className="text-xs text-[#7D93A5]">{st.detail}</div>
                </div>
              </li>
            )
          })}
        </ol>

        <div className="lg:col-span-7 scout-panel p-4 flex flex-col">
          <div className="text-xs font-semibold text-[#0B1B24] mb-2">Live activity log</div>
          <div className="max-h-44 overflow-y-auto space-y-1.5 text-xs text-[#4A6275] pr-1">
            {(events || []).length === 0 ? (
              <div className="text-[#7D93A5]">Waiting for search events...</div>
            ) : (
              (events || []).map((ev, idx) => (
                <div key={idx} className="flex gap-2 leading-relaxed">
                  <span className="shrink-0 font-mono text-[11px] text-[#7D93A5]">
                    {ev.t?.slice(11, 19)}
                  </span>
                  <span>{ev.msg}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
