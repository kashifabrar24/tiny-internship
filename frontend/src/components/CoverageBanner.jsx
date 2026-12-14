export default function CoverageBanner({ coverage }) {
  if (!coverage) return null
  const byType = coverage.by_source_type || {}
  const calls = coverage.calls || {}

  return (
    <div className="scout-panel px-5 py-3.5 text-xs sm:text-sm text-[#4A6275] flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-[#0B1B24]">Source coverage:</span>
        <span>
          Checked <strong className="text-[#0B1B24]">{coverage.checked}</strong> candidates, extracted{' '}
          <strong className="text-[#0B1B24]">{coverage.extracted}</strong> internships.
        </span>
        {Object.keys(byType).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(byType).map(([k, v]) => (
              <span key={k} className="scout-pill badge-neutral !py-0.5 !px-2 text-[11px]">
                {k}: {v}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="font-mono text-xs text-[#7D93A5]">
        TinyFish calls — Search: {calls.search ?? 0} · Fetch: {calls.fetch ?? 0} · Agent:{' '}
        {calls.agent ?? 0}
      </div>
    </div>
  )
}
