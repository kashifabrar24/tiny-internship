export default function TailorModal({ internship, data, loading, error, onClose }) {
  if (!internship && !loading && !data && !error) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1B24]/40 backdrop-blur-[2px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Truth-Locked Resume Tailor"
        className="scout-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[rgba(11,27,36,0.08)] no-print">
          <div>
            <h2 className="text-lg font-semibold text-[#0B1B24]">Truth-Locked Resume Tailor</h2>
            {internship && (
              <p className="text-xs text-[#7D93A5]">
                {internship.role_title} · {internship.company}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data && (
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-secondary !py-1.5 !px-3.5 !text-xs"
              >
                Download / Print PDF
              </button>
            )}
            {internship?.apply_url && (
              <a
                href={internship.apply_url}
                target="_blank"
                rel="noreferrer"
                className="btn-primary !py-1.5 !px-4 !text-xs"
              >
                Apply on Official Page ↗
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary !py-1.5 !px-3 !text-xs"
            >
              Close ✕
            </button>
          </div>
        </div>

        {loading && (
          <div className="scout-panel p-5 text-sm text-[#4A6275]">
            Reordering &amp; sharpening your real experience...
          </div>
        )}

        {error && (
          <div className="rounded-[14px] border border-[#C9453F]/25 bg-[#FCEAE9] p-4 text-sm text-[#C9453F]">
            {error}
          </div>
        )}

        {data && (
          <div className="space-y-4 text-sm">
            {internship && (
              <div className="pb-2 border-b border-[rgba(11,27,36,0.08)]">
                <div className="text-base font-semibold text-[#0B1B24]">
                  Tailored Resume Highlights — {internship.role_title} ({internship.company})
                </div>
              </div>
            )}

            <div className="scout-panel p-4 text-[#0B1B24]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7D93A5] mb-1">
                Summary
              </div>
              <p className="text-sm leading-relaxed text-[#4A6275]">{data.summary_headline}</p>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#0B1B24]">
                Tailored Bullets (Grounded in Your Input)
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-xs leading-relaxed text-[#4A6275]">
                {(data.tailored_bullets || []).map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            {(data.highlighted_projects || []).length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#0B1B24]">Relevant Projects</h3>
                <ul className="space-y-2 text-xs">
                  {data.highlighted_projects.map((p, i) => (
                    <li
                      key={i}
                      className="rounded-[12px] border border-[rgba(11,27,36,0.08)] bg-white p-3"
                    >
                      <span className="font-semibold text-[#0B1B24]">{p.name}:</span>{' '}
                      <span className="text-[#4A6275]">{p.relevance_note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-[14px] border border-[#1F9D6B]/20 bg-[#E6F6EF]/70 p-3.5">
                <div className="font-semibold text-[#1F9D6B] mb-1">Verified Skills</div>
                <p className="text-[#0B1B24]">
                  {(data.verified_skills || []).join(', ') || 'None matched'}
                </p>
              </div>
              <div className="rounded-[14px] border border-[#C77A12]/20 bg-[#FDF1DD]/70 p-3.5">
                <div className="font-semibold text-[#C77A12] mb-1">
                  Unverified / Missing (Do Not Claim)
                </div>
                <p className="text-[#0B1B24]">
                  {(data.unverified_or_missing_skills || []).join(', ') || 'None'}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-[#7D93A5] italic">{data.truth_guarantee_note}</p>
          </div>
        )}
      </div>
    </div>
  )
}
