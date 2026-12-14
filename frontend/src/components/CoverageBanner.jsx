export default function CoverageBanner({ coverage }) {
  if (!coverage) return null
  const byType = coverage.by_source_type || {}
  const calls = coverage.calls || {}

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
      <div>
        <span className="font-semibold text-slate-900">Source Coverage:</span> Checked{' '}
        <strong>{coverage.checked}</strong> candidates, extracted{' '}
        <strong>{coverage.extracted}</strong> internships.{' '}
        {Object.keys(byType).length > 0 && (
          <span>
            (
            {Object.entries(byType)
              .map(([k, v]) => `${k}: ${v}`)
              .join(', ')}
            )
          </span>
        )}
      </div>
      <div className="font-mono text-slate-600">
        TinyFish calls — Search: {calls.search ?? 0} | Fetch: {calls.fetch ?? 0} | Agent:{' '}
        {calls.agent ?? 0}
      </div>
    </div>
  )
}
