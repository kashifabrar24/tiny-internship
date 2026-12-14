export default function LiveStatsRow({ job }) {
  if (!job) return null

  const coverage = job.source_coverage || {}
  const results = job.results || []
  const calls = coverage.calls || {}

  const sourcesChecked = coverage.checked ?? 0
  const internshipsFound = results.length
  const openVerified = results.filter((r) => r.status === 'open').length
  const tinyfishCalls = (calls.search ?? 0) + (calls.fetch ?? 0) + (calls.agent ?? 0)

  const stats = [
    { label: 'Sources checked', value: sourcesChecked },
    { label: 'Internships found', value: internshipsFound },
    { label: 'Open listings verified', value: openVerified },
    { label: 'TinyFish calls', value: tinyfishCalls },
  ]

  return (
    <section className="container-scout py-6 no-print">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => (
          <div
            key={stat.label}
            className="scout-card p-5 text-center fade-up"
            style={{ '--d': `${idx * 0.08}s` }}
          >
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B1B24]">
              {stat.value}
            </div>
            <div className="mt-1 text-xs sm:text-sm font-medium text-[#7D93A5]">{stat.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
