import { useState } from 'react'

const MODE_OPTIONS = [
  {
    value: 'hybrid',
    label: 'Hybrid (Default)',
    desc: 'Recommended default: broad live search with your target companies prioritized first.',
  },
  {
    value: 'discover',
    label: 'Discover for me',
    desc: 'Widest live-web coverage across ATS boards and platforms, but can be noisier.',
  },
  {
    value: 'target',
    label: 'My target companies',
    desc: 'Focused only on your supplied companies or career URLs, but can miss unknown openings.',
  },
]

function TagInput({ label, items, onChange, placeholder }) {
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
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <div className="flex flex-wrap gap-1.5 mb-1.5">
        {items.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1 rounded bg-slate-200 px-2 py-0.5 text-xs text-slate-800"
          >
            {item}
            <button
              type="button"
              onClick={() => onChange(items.filter((x) => x !== item))}
              className="text-slate-500 hover:text-slate-900 font-bold"
              aria-label={`Remove ${item}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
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
          className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
        />
        <button
          type="button"
          onClick={addTag}
          className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium hover:bg-slate-200"
        >
          Add
        </button>
      </div>
    </div>
  )
}

export default function SearchForm({ form, setForm, onSubmit, isRunning }) {
  const [showPrefs, setShowPrefs] = useState(false)
  const needsTarget = form.search_mode === 'target' || form.search_mode === 'hybrid'

  const updatePref = (key, val) => {
    setForm((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, [key]: val },
    }))
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      className="rounded-lg border border-slate-200 bg-white p-4 space-y-4 no-print"
    >
      <div>
        <span className="block text-sm font-semibold text-slate-800 mb-2">Search Mode</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {MODE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`cursor-pointer rounded border p-2.5 text-sm ${
                form.search_mode === opt.value
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2 font-medium text-slate-900">
                <input
                  type="radio"
                  name="search_mode"
                  value={opt.value}
                  checked={form.search_mode === opt.value}
                  onChange={(e) => setForm((p) => ({ ...p, search_mode: e.target.value }))}
                />
                {opt.label}
              </div>
              <p className="mt-1 text-xs text-slate-600">{opt.desc}</p>
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TagInput
          label="Skills"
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Degree</label>
          <input
            type="text"
            value={form.degree}
            onChange={(e) => setForm((p) => ({ ...p, degree: e.target.value }))}
            placeholder="e.g. B.Tech CSE"
            className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Graduation Year</label>
          <input
            type="number"
            min={2024}
            max={2032}
            value={form.graduation_year}
            onChange={(e) => setForm((p) => ({ ...p, graduation_year: Number(e.target.value) || 2028 }))}
            className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            GitHub Username <span className="text-slate-400 font-normal">(optional, public)</span>
          </label>
          <input
            type="text"
            value={form.github_username}
            onChange={(e) => setForm((p) => ({ ...p, github_username: e.target.value }))}
            placeholder="e.g. torvalds"
            className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
          />
        </div>
      </div>

      {needsTarget && (
        <TagInput
          label="Target Companies or Career URLs (Required for Target & Hybrid)"
          items={form.target_companies}
          onChange={(target_companies) => setForm((p) => ({ ...p, target_companies }))}
          placeholder="e.g. Nvidia, Razorpay, or https://boards.greenhouse.io/..."
        />
      )}

      <div>
        <button
          type="button"
          onClick={() => setShowPrefs((v) => !v)}
          className="text-sm font-medium text-blue-700 hover:underline"
        >
          {showPrefs ? '▼ Hide Optional Preferences' : '▶ Show Optional Preferences'}
        </button>
        <span className="ml-2 text-xs text-slate-500">
          Preferences improve ranking but never hide roles.
        </span>

        {showPrefs && (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-4 gap-3 rounded border border-slate-200 bg-slate-50 p-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={form.preferences.location}
                onChange={(e) => updatePref('location', e.target.value)}
                placeholder="e.g. Bengaluru"
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Work Mode</label>
              <select
                value={form.preferences.work_mode}
                onChange={(e) => updatePref('work_mode', e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm"
              >
                <option value="">Any</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="on-site">On-site</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Duration (months)</label>
              <input
                type="number"
                min={1}
                max={12}
                value={form.preferences.min_duration_months}
                onChange={(e) => updatePref('min_duration_months', e.target.value)}
                placeholder="e.g. 2"
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Min Stipend</label>
              <input
                type="text"
                value={form.preferences.min_stipend}
                onChange={(e) => updatePref('min_stipend', e.target.value)}
                placeholder="e.g. 30000"
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm"
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Resume Text <span className="text-slate-400 font-normal">(optional, session-only, improves ranking & tailoring)</span>
        </label>
        <textarea
          rows={3}
          value={form.resume_text}
          onChange={(e) => setForm((p) => ({ ...p, resume_text: e.target.value }))}
          placeholder="Paste plain-text resume bullets or summary..."
          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-sm"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <p className="text-xs text-slate-500">
          Read-only live web search via TinyFish. No logins or applications are ever submitted.
        </p>
        <button
          type="submit"
          disabled={isRunning}
          className="rounded bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isRunning ? 'Searching Live Web...' : 'Find Internships'}
        </button>
      </div>
    </form>
  )
}
