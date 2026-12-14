export default function SkillGapModal({ data, loading, error, onClose }) {
  if (!loading && !data && !error) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1B24]/40 backdrop-blur-[2px] p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="GitHub Stack and Skill Gap Analyzer"
        className="scout-card max-h-[85vh] w-full max-w-2xl overflow-y-auto p-6 space-y-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[rgba(11,27,36,0.08)]">
          <div>
            <h2 className="text-lg font-semibold text-[#0B1B24]">
              GitHub Stack &amp; Skill-Gap Analyzer
            </h2>
            <p className="text-xs text-[#7D93A5]">
              Inspects your public repos &amp; READMEs against missing skills in top roles
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary !py-1.5 !px-3 !text-xs"
          >
            Close ✕
          </button>
        </div>

        {loading && (
          <div className="scout-panel p-5 text-sm text-[#4A6275]">
            Inspecting public GitHub repositories, manifests, and internship requirements...
          </div>
        )}

        {error && (
          <div className="rounded-[14px] border border-[#C9453F]/25 bg-[#FCEAE9] p-4 text-sm text-[#C9453F]">
            {error}
          </div>
        )}

        {data && (
          <div className="space-y-4 text-sm">
            {data.github?.username ? (
              <div className="scout-panel p-4 space-y-1.5">
                <div className="font-semibold text-[#0B1B24]">GitHub: @{data.github.username}</div>
                {data.github.error ? (
                  <p className="text-xs text-[#C77A12]">{data.github.error}</p>
                ) : (
                  <>
                    <p className="text-xs text-[#4A6275]">
                      <span className="text-[#7D93A5]">Languages:</span>{' '}
                      {(data.github.languages || []).join(', ') || 'None'}
                    </p>
                    <p className="text-xs text-[#4A6275]">
                      <span className="text-[#7D93A5]">Topics:</span>{' '}
                      {(data.github.topics || []).join(', ') || 'None'}
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="scout-panel p-4 text-xs text-[#4A6275]">
                Tip: Add your public GitHub username in the top-right <strong>Upload Resume / GitHub</strong> drawer to get a per-repository review.
              </div>
            )}

            {(data.repo_reviews || []).length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#0B1B24]">Inspected GitHub Projects</h3>
                <div className="space-y-2.5">
                  {data.repo_reviews.map((repo) => (
                    <div
                      key={repo.name}
                      className="rounded-[14px] border border-[rgba(11,27,36,0.08)] bg-white p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#0B1B24]">{repo.name}</span>
                        <div className="flex flex-wrap gap-1">
                          {(repo.detected_stack || []).map((st) => (
                            <span key={st} className="scout-pill badge-neutral !py-0.5 !px-2 text-[11px]">
                              {st}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="text-[#1F9D6B]">
                        <strong>Strong:</strong> {repo.strengths}
                      </p>
                      <p className="text-[#C77A12]">
                        <strong>Improve:</strong> {repo.improvements}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(data.skills_to_improve || []).length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#0B1B24]">Recommended Tech Stack to Improve</h3>
                <div className="flex flex-wrap gap-1.5">
                  {data.skills_to_improve.map((s) => (
                    <span key={s} className="scout-pill badge-warning">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#0B1B24]">Top Missing Skills Across Results</h3>
              {(data.top_missing || []).length === 0 ? (
                <p className="scout-pill badge-success">
                  No major skill gaps detected against these listings.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {data.top_missing.map((m) => (
                    <li
                      key={m.skill}
                      className="flex items-center justify-between rounded-[12px] border border-[rgba(11,27,36,0.08)] bg-white px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#0B1B24]">{m.skill}</span>
                      <span className="text-[#7D93A5]">Needed by {m.roles_needing} role(s)</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {data.suggested_project && (
              <div className="rounded-[14px] border border-[#2F7FB5]/20 bg-[#E3F0FA]/60 p-4 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#256A99]">
                  What to Build Next
                </div>
                <div className="text-base font-semibold text-[#0B1B24]">
                  {data.suggested_project.title}
                </div>
                <p className="text-xs leading-relaxed text-[#4A6275]">
                  {data.suggested_project.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(data.suggested_project.skills_covered || []).map((s) => (
                    <span key={s} className="scout-pill badge-primary">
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
