export default function FailedSourcesBanner({ failedSources }) {
  if (!failedSources || failedSources.length === 0) return null

  return (
    <div className="rounded-[14px] border border-[rgba(199,122,18,0.22)] bg-[#FDF1DD]/55 px-5 py-4 text-xs sm:text-sm text-[#4A6275] space-y-2.5">
      <div className="flex items-center gap-2 font-semibold text-[#0B1B24]">
        <span className="scout-pill badge-warning !py-0.5 !px-2.5">
          {failedSources.length} skipped
        </span>
        <span>Sources we could not read — reported transparently</span>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {failedSources.map((fs, i) => (
          <li
            key={i}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 border border-[rgba(11,27,36,0.06)] px-3 py-2 text-xs"
          >
            <span className="font-mono font-medium text-[#0B1B24] truncate max-w-[220px]">
              {fs.domain || fs.url}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="scout-pill badge-warning !py-0.5 !px-2 font-mono text-[11px]">
                {fs.reason}
              </span>
              {fs.detail && <span className="text-[#7D93A5]">({fs.detail})</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
