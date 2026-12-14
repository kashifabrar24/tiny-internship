export default function CalendarClashDrawer({
  open,
  calendarState,
  setCalendarState,
  results,
  onClose,
  onRunVitCheck,
  onUploadIcs,
}) {
  if (!open) return null

  const { data, error, icalUrl, useVit, icsContent } = calendarState
  const perInternship = data?.per_internship || {}
  const hasResults = (results || []).length > 0

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0B1B24]/30 backdrop-blur-[2px] no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Google Calendar & Exam Clash Setup"
        className="h-full w-full max-w-lg overflow-y-auto bg-white border-l border-[rgba(11,27,36,0.08)] p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[rgba(11,27,36,0.08)]">
          <div>
            <h2 className="text-lg font-semibold text-[#0B1B24]">Google Calendar &amp; Exams</h2>
            <p className="text-xs text-[#7D93A5]">
              Connect once per session. Automatically checks deadlines &amp; duration clashes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar drawer"
            className="btn-secondary !py-1.5 !px-3 !text-xs"
          >
            Done ✕
          </button>
        </div>

        {/* Google Calendar iCal URL */}
        <div className="scout-panel p-4 space-y-2.5">
          <label className="block text-sm font-semibold text-[#0B1B24]">
            Google Calendar Secret iCal URL <span className="text-xs font-normal text-[#7D93A5]">(optional)</span>
          </label>
          <input
            type="url"
            value={icalUrl}
            onChange={(e) => setCalendarState((c) => ({ ...c, icalUrl: e.target.value }))}
            placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
            className="scout-input !text-xs"
          />
          <p className="text-[11px] leading-relaxed text-[#7D93A5]">
            In Google Calendar: <em>Settings → Select your calendar → Integrate calendar → Secret address in iCal format</em>. Saved in your tab session only.
          </p>
        </div>

        {/* VIT Preset + .ics Upload */}
        <div className="flex flex-wrap items-center justify-between gap-3 scout-panel p-4">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#0B1B24] cursor-pointer">
            <input
              type="checkbox"
              checked={useVit}
              onChange={(e) => setCalendarState((c) => ({ ...c, useVit: e.target.checked }))}
              className="accent-[#2F7FB5]"
            />
            Include VIT Academic Calendar (2026–27 CAT-1/CAT-2/FAT)
          </label>

          <label className="btn-secondary !py-1.5 !px-3.5 !text-xs cursor-pointer">
            {icsContent ? 'Replace .ics File' : 'Upload .ics File'}
            <input type="file" accept=".ics" onChange={onUploadIcs} className="hidden" />
          </label>
        </div>

        {hasResults ? (
          <button
            type="button"
            onClick={onRunVitCheck}
            className="btn-primary w-full !py-2.5 !text-sm"
          >
            Run Clash Check on Current Results
          </button>
        ) : (
          <div className="rounded-[12px] bg-[#E3F0FA]/60 px-4 py-3 text-xs text-[#256A99]">
            Your calendar settings are saved for this session and will run automatically as soon as your search finishes.
          </div>
        )}

        {error && (
          <div className="rounded-[14px] border border-[#C9453F]/25 bg-[#FCEAE9] p-4 text-sm text-[#C9453F]">
            {error}
          </div>
        )}

        {data && (
          <div className="space-y-4">
            <div className="scout-panel p-4 text-xs space-y-1">
              <div className="text-[#4A6275]">
                Loaded <strong className="text-[#0B1B24]">{data.events_loaded}</strong>{' '}
                exam/calendar event(s)
              </div>
              <div className="text-[#4A6275]">
                Suggested next free prep date:{' '}
                <strong className="text-[#0B1B24]">{data.next_free_prep_date}</strong>
              </div>
            </div>

            <ul className="space-y-2">
              {(results || []).map((item) => {
                const info = perInternship[item.id]
                if (!info) return null
                const isClash = info.status === 'Exam Clash'
                return (
                  <li
                    key={item.id}
                    className="rounded-[14px] border border-[rgba(11,27,36,0.08)] bg-white p-3.5 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#0B1B24]">
                        {item.role_title} · {item.company}
                      </span>
                      <span className={`scout-pill ${isClash ? 'badge-danger' : 'badge-success'}`}>
                        {info.status}
                      </span>
                    </div>
                    {info.note && <p className="text-[#4A6275]">{info.note}</p>}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
