export default function TailorModal({ internship, data, loading, error, onClose }) {
  if (!internship && !loading && !data && !error) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b pb-2 no-print">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Truth-Locked Resume Tailor</h2>
            {internship && (
              <p className="text-xs text-slate-500">
                {internship.role_title} @ {internship.company}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {data && (
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Download / Print PDF
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
            >
              Close ✕
            </button>
          </div>
        </div>

        {loading && <p className="text-sm text-slate-600">Reordering & sharpening your real experience...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {data && (
          <div className="space-y-4 text-sm">
            {internship && (
              <div className="border-b pb-2">
                <div className="text-base font-bold text-slate-900">
                  Tailored Resume Highlights — {internship.role_title} ({internship.company})
                </div>
              </div>
            )}

            <div className="rounded bg-slate-50 p-3 text-slate-800">
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1">Summary</div>
              <p>{data.summary_headline}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-800 mb-1">Tailored Bullets (Grounded in Your Input)</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-700">
                {(data.tailored_bullets || []).map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            {(data.highlighted_projects || []).length > 0 && (
              <div>
                <h3 className="font-semibold text-slate-800 mb-1">Relevant Projects</h3>
                <ul className="space-y-1 text-xs">
                  {data.highlighted_projects.map((p, i) => (
                    <li key={i} className="rounded border p-2">
                      <span className="font-semibold">{p.name}:</span> {p.relevance_note}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded border border-emerald-200 bg-emerald-50 p-2.5">
                <div className="font-semibold text-emerald-800 mb-1">Verified Skills</div>
                <p>{(data.verified_skills || []).join(', ') || 'None matched'}</p>
              </div>
              <div className="rounded border border-amber-200 bg-amber-50 p-2.5">
                <div className="font-semibold text-amber-800 mb-1">Unverified / Missing (Do Not Claim)</div>
                <p>{(data.unverified_or_missing_skills || []).join(', ') || 'None'}</p>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 italic">{data.truth_guarantee_note}</p>
          </div>
        )}
      </div>
    </div>
  )
}
