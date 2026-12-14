export default function ProgressPanel({ job }) {
  if (!job) return null

  const { state, stage, progress, events, error } = job
  const pct = progress?.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2 no-print">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              state === 'running'
                ? 'bg-blue-600 animate-pulse'
                : state === 'done'
                ? 'bg-emerald-600'
                : 'bg-red-600'
            }`}
          />
          <span>
            Status: <span className="uppercase">{state}</span> — Stage: <span className="capitalize">{stage}</span>
          </span>
        </div>
        <span className="text-xs font-mono text-slate-600">
          Processed {progress?.done ?? 0} / {progress?.total ?? 0} candidates ({pct}%)
        </span>
      </div>

      {progress?.total > 0 && (
        <div className="h-1.5 w-full rounded bg-slate-100 overflow-hidden">
          <div className="h-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}

      {error && (
        <div className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">
          Error: {error}
        </div>
      )}

      <div className="max-h-36 overflow-y-auto rounded bg-slate-900 p-2.5 font-mono text-xs text-slate-200 space-y-0.5">
        {(events || []).map((ev, idx) => (
          <div key={idx}>
            <span className="text-slate-400">[{ev.t?.slice(11, 19)}]</span> {ev.msg}
          </div>
        ))}
      </div>
    </div>
  )
}
