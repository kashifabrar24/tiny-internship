const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'unverified', label: 'Unverified' },
]

const WORK_MODE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'on-site', label: 'On-site' },
  { value: 'not stated', label: 'Not stated' },
]

const SOURCE_TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'employer_ats', label: 'Employer ATS' },
  { value: 'official_career_site', label: 'Official Site' },
  { value: 'job_platform', label: 'Job Platform' },
  { value: 'other', label: 'Other' },
]

function ChipGroup({ label, options, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-semibold text-[#7D93A5] mr-1">{label}:</span>
      {options.map((opt) => {
        const active = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              active
                ? 'bg-[#2F7FB5] text-white'
                : 'bg-[#F2F6FA] text-[#4A6275] hover:bg-[#E3F0FA] hover:text-[#0B1B24]'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export default function FilterBar({
  filters,
  setFilters,
  onExportCsv,
  onExportJson,
  onExportAllIcs,
  count,
}) {
  return (
    <div id="results" className="scout-card p-5 space-y-4 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[rgba(11,27,36,0.08)]">
        <div>
          <h2 className="text-xl font-semibold text-[#0B1B24]">
            Ranked results{' '}
            <span className="ml-1 text-sm font-medium text-[#7D93A5]">({count})</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            disabled={count === 0}
            className="btn-secondary !py-1.5 !px-3.5 !text-xs"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={onExportJson}
            disabled={count === 0}
            className="btn-secondary !py-1.5 !px-3.5 !text-xs"
          >
            Export JSON
          </button>
          {onExportAllIcs && (
            <button
              type="button"
              onClick={onExportAllIcs}
              disabled={count === 0}
              className="btn-secondary !py-1.5 !px-3.5 !text-xs"
            >
              Export all deadlines (.ics)
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ChipGroup
            label="Status"
            options={STATUS_OPTIONS}
            value={filters.status}
            onChange={(status) => setFilters((f) => ({ ...f, status }))}
          />

          <label className="flex items-center gap-3 text-xs font-semibold text-[#0B1B24]">
            <span className="text-[#7D93A5]">Min score:</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={filters.min_score}
              onChange={(e) => setFilters((f) => ({ ...f, min_score: Number(e.target.value) || 0 }))}
              className="w-28 accent-[#2F7FB5] cursor-pointer"
            />
            <span className="w-9 text-right font-semibold text-[#2F7FB5]">
              {filters.min_score}+
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
          <ChipGroup
            label="Work mode"
            options={WORK_MODE_OPTIONS}
            value={filters.work_mode}
            onChange={(work_mode) => setFilters((f) => ({ ...f, work_mode }))}
          />

          <ChipGroup
            label="Source"
            options={SOURCE_TYPE_OPTIONS}
            value={filters.source_type}
            onChange={(source_type) => setFilters((f) => ({ ...f, source_type }))}
          />
        </div>
      </div>
    </div>
  )
}
