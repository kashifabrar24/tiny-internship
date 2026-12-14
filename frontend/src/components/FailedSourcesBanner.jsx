export default function FailedSourcesBanner({ failedSources }) {
  if (!failedSources || failedSources.length === 0) return null

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
      <div className="font-semibold">
        Skipped / Failed Sources ({failedSources.length}) — reported transparently:
      </div>
      <ul className="list-disc pl-5 space-y-0.5">
        {failedSources.map((fs, i) => (
          <li key={i}>
            <span className="font-mono font-medium">{fs.domain || fs.url}</span> —{' '}
            <span className="rounded bg-amber-200 px-1.5 py-0.5 font-mono text-[11px]">
              {fs.reason}
            </span>{' '}
            {fs.detail && <span className="text-amber-800">({fs.detail})</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
