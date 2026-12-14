import { useState } from 'react'

const MODE_OPTIONS = [
  {
    value: 'hybrid',
    label: 'Hybrid',
    tag: 'Recommended',
    desc: 'Broad live search with your target companies prioritized first.',
  },
  {
    value: 'discover',
    label: 'Discover for me',
    tag: null,
    desc: 'Widest live-web coverage across ATS boards and platforms; can be noisier.',
  },
  {
    value: 'target',
    label: 'My target companies',
    tag: null,
    desc: 'Focused only on your supplied companies or career URLs; can miss unknown openings.',
  },
]

function TagInput({ label, items, onChange, placeholder, inputRef }) {
  const [draft, setDraft] = useState('')

  const addTag = () => {
    const cleaned = draft.trim()
    if (!cleaned) return
    const parts = cleaned
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !items.includes(s))
    if (parts.length) {
      onChange([...items, ...parts])
    }
    setDraft('')
  }

  return (
    <div>
      <label className="block text-sm font-semibold text-[#0B1B24] mb-2">{label}</label>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {items.map((item) => (
            <span key={item} className="scout-pill badge-primary !py-1 !px-2.5 text-xs">
              {item}
              <button
                type="button"
                onClick={() => onChange(items.filter((x) => x !== item))}
                className="ml-0.5 text-[#256A99] hover:text-[#0B1B24] font-bold leading-none cursor-pointer"
                aria-label={`Remove ${item}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addTag()
            }
          }}
          placeholder={placeholder}
          className="scout-input flex-1"
        />
        <button type="button" onClick={addTag} className="btn-secondary !px-4 shrink-0">
          Add
        </button>
      </div>
    </div>
  )
}

export default function SearchForm({
  form,
  setForm,
  onSubmit,
  isRunning,
  presets,
  presetKey,
  onApplyPreset,
  firstInputRef,
  hasResume,
  hasCalendar,
  onOpenResumeModal,
  onOpenCalendarModal,
}) {
  const [showPrefs, setShowPrefs] = useState(false)
  const needsTarget = form.search_mode === 'target' || form.search_mode === 'hybrid'

  const updatePref = (key, val) => {
    setForm((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, [key]: val },
    }))
  }

  return (
    <section id="search" className="container-scout -mt-14 relative z-10 no-print">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
        className="scout-card p-6 sm:p-9 space-y-8"
      >
        {/* Top bar: Presets */}
        {presets && (
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[rgba(11,27,36,0.08)]">
            <div>
              <h2 className="text-xl font-semibold text-[#0B1B24]">Find matching internships</h2>
              <p className="text-xs sm:text-sm text-[#7D93A5] mt-0.5">
                Pick a quick demo profile or fill in your qualifications and search strategy step by step.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {Object.entries(presets).map(([key, p]) => {
                const active = presetKey === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onApplyPreset(key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2F7FB5] text-white'
                        : 'bg-[#F2F6FA] text-[#4A6275] hover:bg-[#E3F0FA] hover:text-[#0B1B24]'
                    }`}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* STEP 1: Qualifications & Skills */}
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E3F0FA] text-xs font-bold text-[#2F7FB5]">
              1
            </span>
            <h3 className="text-base font-semibold text-[#0B1B24]">
              Your Qualifications &amp; Skills
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#0B1B24] mb-1.5">Degree / Branch</label>
              <input
                ref={firstInputRef}
                type="text"
                value={form.degree}
                onChange={(e) => setForm((p) => ({ ...p, degree: e.target.value }))}
                placeholder="e.g. B.Tech Computer Science"
                className="scout-input"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#0B1B24] mb-1.5">Graduation Year</label>
              <input
                type="number"
                min={2024}
                max={2032}
                value={form.graduation_year}
                onChange={(e) =>
                  setForm((p) => ({ ...p, graduation_year: Number(e.target.value) || 2028 }))
                }
                className="scout-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <TagInput
              label="Technical Skills"
              items={form.skills}
              onChange={(skills) => setForm((p) => ({ ...p, skills }))}
              placeholder="e.g. Python, React, PyTorch (Enter or comma)"
            />
            <TagInput
              label="Preferred Roles"
              items={form.preferred_roles}
              onChange={(preferred_roles) => setForm((p) => ({ ...p, preferred_roles }))}
              placeholder="e.g. ML Intern, Software Engineer Intern"
            />
          </div>
        </div>

        {/* STEP 2: Search Strategy & Targets */}
        <div className="space-y-5 pt-6 border-t border-[rgba(11,27,36,0.08)]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E3F0FA] text-xs font-bold text-[#2F7FB5]">
              2
            </span>
            <h3 className="text-base font-semibold text-[#0B1B24]">
              Where &amp; How to Search
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {MODE_OPTIONS.map((opt) => {
              const selected = form.search_mode === opt.value
              return (
                <label
                  key={opt.value}
                  className={`cursor-pointer rounded-[14px] border p-4 transition-all ${
                    selected
                      ? 'border-[#2F7FB5] bg-[#E3F0FA]/55 shadow-sm'
                      : 'border-[rgba(11,27,36,0.08)] bg-white hover:bg-[#F7FAFD]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 font-semibold text-sm text-[#0B1B24]">
                      <input
                        type="radio"
                        name="search_mode"
                        value={opt.value}
                        checked={selected}
                        onChange={(e) => setForm((p) => ({ ...p, search_mode: e.target.value }))}
                        className="accent-[#2F7FB5]"
                      />
                      {opt.label}
                    </div>
                    {opt.tag && (
                      <span className="scout-pill badge-primary !text-[11px] !py-0.5 !px-2">
                        {opt.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4A6275]">{opt.desc}</p>
                </label>
              )
            })}
          </div>

          {needsTarget && (
            <TagInput
              label="Target Companies or Career URLs (Required for Hybrid & Target)"
              items={form.target_companies}
              onChange={(target_companies) => setForm((p) => ({ ...p, target_companies }))}
              placeholder="e.g. Nvidia, Razorpay, or https://boards.greenhouse.io/..."
            />
          )}
        </div>

        {/* STEP 3: Optional Preferences */}
        <div className="pt-6 border-t border-[rgba(11,27,36,0.08)]">
          <div className="scout-panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPrefs((v) => !v)}
                className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#0B1B24] hover:text-[#2F7FB5] cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E3F0FA] text-xs font-bold text-[#2F7FB5]">
                  3
                </span>
                <span>Optional Preferences (Location, Stipend, Duration)</span>
                <svg
                  className={`h-4 w-4 text-[#2F7FB5] transition-transform ${showPrefs ? 'rotate-90' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <span className="text-xs text-[#7D93A5]">
                Improves ranking only — never hides valid roles.
              </span>
            </div>

            {showPrefs && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-[rgba(11,27,36,0.08)]">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1B24] mb-1">Location</label>
                  <input
                    type="text"
                    value={form.preferences.location}
                    onChange={(e) => updatePref('location', e.target.value)}
                    placeholder="e.g. Bengaluru"
                    className="scout-input !py-2 !text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1B24] mb-1">Work Mode</label>
                  <select
                    value={form.preferences.work_mode}
                    onChange={(e) => updatePref('work_mode', e.target.value)}
                    className="scout-input !py-2 !text-sm"
                  >
                    <option value="">Any</option>
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="on-site">On-site</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1B24] mb-1">
                    Min Duration (months)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={form.preferences.min_duration_months}
                    onChange={(e) => updatePref('min_duration_months', e.target.value)}
                    placeholder="e.g. 2"
                    className="scout-input !py-2 !text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1B24] mb-1">Min Stipend</label>
                  <input
                    type="text"
                    value={form.preferences.min_stipend}
                    onChange={(e) => updatePref('min_stipend', e.target.value)}
                    placeholder="e.g. 30000"
                    className="scout-input !py-2 !text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom bar: Session status + Submit */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[rgba(11,27,36,0.08)]">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onOpenResumeModal}
              className="rounded-full bg-[#F2F6FA] hover:bg-[#E3F0FA] px-3 py-1.5 font-medium text-[#4A6275] transition-colors cursor-pointer"
            >
              Resume / GitHub:{' '}
              <strong className={hasResume ? 'text-[#1F9D6B]' : 'text-[#0B1B24]'}>
                {hasResume ? 'Loaded ✓' : 'Optional (Add)'}
              </strong>
            </button>
            <button
              type="button"
              onClick={onOpenCalendarModal}
              className="rounded-full bg-[#F2F6FA] hover:bg-[#E3F0FA] px-3 py-1.5 font-medium text-[#4A6275] transition-colors cursor-pointer"
            >
              Calendar:{' '}
              <strong className={hasCalendar ? 'text-[#1F9D6B]' : 'text-[#0B1B24]'}>
                {hasCalendar ? 'Google + VIT Linked ✓' : 'VIT Preset (Add Google)'}
              </strong>
            </button>
          </div>

          <button
            type="submit"
            disabled={isRunning}
            className="btn-primary !px-7 !py-3 text-sm sm:text-base"
          >
            {isRunning ? 'Searching Live Web...' : 'Find Internships'}
          </button>
        </div>
      </form>
    </section>
  )
}
