export default function SkillGapModal({ data, loading, error, onClose }) {
  if (!loading && !data && !error) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 no-print">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h2 className="text-lg font-bold text-slate-900">GitHub Stack & Skill Gap Analyzer</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            Close ✕
          </button>
        </div>

        {loading && <p className="text-sm text-slate-600">Analyzing public GitHub repositories & internship requirements...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {data && (
          <div className="space-y-4 text-sm">
            {data.github?.username && (
              <div className="rounded border border-slate-200 bg-slate-50 p-3 space-y-1">
                <div className="font-semibold text-slate-800">
                  GitHub: @{data.github.username}
                </div>
                {data.github.error ? (
                  <p className="text-xs text-amber-700">{data.github.error}</p>
                ) : (
                  <>
                    <p className="text-xs text-slate-600">
                      Detected Languages: {(data.github.languages || []).join(', ') || 'None'}
                    </p>
                    <p className="text-xs text-slate-600">
                      Topics: {(data.github.topics || []).join(', ') || 'None'}
                    </p>
                  </>
                )}
              </div>
            )}

            <div>
              <h3 className="font-semibold text-slate-800 mb-1.5">Top Missing Skills Across Results</h3>
              {(data.top_missing || []).length === 0 ? (
                <p className="text-xs text-emerald-700">No major skill gaps detected against these listings.</p>
              ) : (
                <ul className="space-y-1">
                  {data.top_missing.map((m) => (
                    <li key={m.skill} className="flex items-center justify-between rounded border px-2.5 py-1.5 text-xs">
                      <span className="font-semibold text-slate-800">{m.skill}</span>
                      <span className="text-slate-500">Needed by {m.roles_needing} role(s)</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {data.suggested_project && (
              <div className="rounded border border-blue-200 bg-blue-50 p-3 space-y-1">
                <div className="text-xs font-semibold uppercase text-blue-700">What to Build Next</div>
                <div className="font-bold text-slate-900">{data.suggested_project.title}</div>
                <p className="text-xs text-slate-700">{data.suggested_project.description}</p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {(data.suggested_project.skills_covered || []).map((s) => (
                    <span key={s} className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
