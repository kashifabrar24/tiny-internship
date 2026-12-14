export default function FilterBar({ filters, setFilters, onExportCsv, onExportJson, count }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 no-print">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="rounded border border-slate-300 px-2 py-1 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="unverified">Unverified</option>
        </select>

        <select
          value={filters.work_mode}
          onChange={(e) => setFilters((f) => ({ ...f, work_mode: e.target.value }))}
          className="rounded border border-slate-300 px-2 py-1 text-xs"
        >
          <option value="all">All Work Modes</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="on-site">On-site</option>
          <option value="not stated">Not Stated</option>
        </select>

        <select
          value={filters.source_type}
          onChange={(e) => setFilters((f) => ({ ...f, source_type: e.target.value }))}
          className="rounded border border-slate-300 px-2 py-1 text-xs"
        >
          <option value="all">All Source Types</option>
          <option value="employer_ats">Employer ATS</option>
          <option value="official_career_site">Official Career Site</option>
          <option value="job_platform">Job Platform</option>
          <option value="other">Other</option>
        </select>

        <label className="flex items-center gap-1.5 text-xs text-slate-700">
          Min Score:
          <input
            type="number"
            min={0}
            max={100}
            value={filters.min_score}
            onChange={(e) => setFilters((f) => ({ ...f, min_score: Number(e.target.value) || 0 }))}
            className="w-16 rounded border border-slate-300 px-2 py-1 text-xs"
          />
        </label>

        <span className="text-xs text-slate-500">Showing {count} result(s)</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onExportCsv}
          disabled={count === 0}
          className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 disabled:opacity-40"
        >
          Export CSV
        </button>
        <button
          type="button"
          onClick={onExportJson}
          disabled={count === 0}
          className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 disabled:opacity-40"
        >
          Export JSON
        </button>
      </div>
    </div>
  )
}
