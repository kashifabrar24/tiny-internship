import { useEffect, useMemo, useRef, useState } from 'react'
import {
  analyzeSkillGap,
  checkCalendar,
  getJobStatus,
  startSearch,
  tailorResume,
} from './api'
import CoverageBanner from './components/CoverageBanner'
import FailedSourcesBanner from './components/FailedSourcesBanner'
import FilterBar from './components/FilterBar'
import InternshipCard from './components/InternshipCard'
import ProgressPanel from './components/ProgressPanel'
import SearchForm from './components/SearchForm'
import SkillGapModal from './components/SkillGapModal'
import TailorModal from './components/TailorModal'
import { PROFILE_PRESETS } from './presets'
import { exportCSV, exportJSON } from './utils/exportUtils'

export default function App() {
  const [presetKey, setPresetKey] = useState('profile_a')
  const [form, setForm] = useState(() => structuredClone(PROFILE_PRESETS.profile_a))

  const [job, setJob] = useState(null)
  const [submitError, setSubmitError] = useState('')
  const pollRef = useRef(null)

  const [filters, setFilters] = useState({
    status: 'all',
    work_mode: 'all',
    source_type: 'all',
    min_score: 0,
  })

  // P2 states
  const [skillGapState, setSkillGapState] = useState({ loading: false, data: null, error: '' })
  const [tailorState, setTailorState] = useState({
    internship: null,
    loading: false,
    data: null,
    error: '',
  })
  const [calendarState, setCalendarState] = useState({
    active: false,
    useVit: true,
    icsContent: '',
    data: null,
    error: '',
  })

  const applyPreset = (key) => {
    setPresetKey(key)
    setForm(structuredClone(PROFILE_PRESETS[key]))
  }

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  const handleSearch = async () => {
    setSubmitError('')
    setCalendarState((c) => ({ ...c, data: null }))
    if (pollRef.current) clearInterval(pollRef.current)

    const payload = {
      search_mode: form.search_mode,
      profile: {
        skills: form.skills,
        preferred_roles: form.preferred_roles,
        degree: form.degree,
        graduation_year: Number(form.graduation_year) || 2028,
        github_username: form.github_username.trim() || null,
        resume_text: form.resume_text.trim() || null,
      },
      target_companies: form.target_companies,
      preferences: {
        location: form.preferences.location?.trim() || null,
        work_mode: form.preferences.work_mode || null,
        min_duration_months: form.preferences.min_duration_months
          ? Number(form.preferences.min_duration_months)
          : null,
        min_stipend: form.preferences.min_stipend?.trim() || null,
        domains: form.preferences.domains || [],
      },
      max_results: 10,
    }

    try {
      const { job_id } = await startSearch(payload)
      const initial = await getJobStatus(job_id)
      setJob(initial)

      pollRef.current = setInterval(async () => {
        try {
          const updated = await getJobStatus(job_id)
          setJob(updated)
          if (updated.state === 'done' || updated.state === 'failed') {
            clearInterval(pollRef.current)
            pollRef.current = null
          }
        } catch (err) {
          clearInterval(pollRef.current)
          pollRef.current = null
          setSubmitError(err.message)
        }
      }, 1500)
    } catch (err) {
      setSubmitError(err.message)
    }
  }

  const filteredResults = useMemo(() => {
    const list = job?.results || []
    return list.filter((item) => {
      if (filters.status !== 'all' && item.status !== filters.status) return false
      if (filters.work_mode !== 'all' && item.work_mode !== filters.work_mode) return false
      if (filters.source_type !== 'all' && item.source_type !== filters.source_type) return false
      if ((item.match_score ?? 100) < filters.min_score) return false
      return true
    })
  }, [job, filters])

  const handleSkillGap = async () => {
    if (!job?.job_id) return
    setSkillGapState({ loading: true, data: null, error: '' })
    try {
      const data = await analyzeSkillGap({
        job_id: job.job_id,
        github_username: form.github_username.trim() || null,
        resume_text: form.resume_text.trim() || null,
      })
      setSkillGapState({ loading: false, data, error: '' })
    } catch (err) {
      setSkillGapState({ loading: false, data: null, error: err.message })
    }
  }

  const handleTailor = async (internship) => {
    if (!job?.job_id) return
    setTailorState({ internship, loading: true, data: null, error: '' })
    try {
      const data = await tailorResume({
        job_id: job.job_id,
        internship_id: internship.id,
        resume_text: form.resume_text.trim() || null,
        github_username: form.github_username.trim() || null,
      })
      setTailorState({ internship, loading: false, data, error: '' })
    } catch (err) {
      setTailorState({ internship, loading: false, data: null, error: err.message })
    }
  }

  const runCalendarCheck = async (useVit = calendarState.useVit, icsText = calendarState.icsContent) => {
    if (!job?.job_id) return
    try {
      const data = await checkCalendar({
        job_id: job.job_id,
        use_vit_preset: useVit,
        ics_content: icsText || null,
      })
      setCalendarState((c) => ({ ...c, active: true, useVit, icsContent: icsText, data, error: '' }))
    } catch (err) {
      setCalendarState((c) => ({ ...c, error: err.message }))
    }
  }

  const handleIcsUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    runCalendarCheck(calendarState.useVit, text)
  }

  const isRunning = job?.state === 'running'

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white px-4 py-3 no-print">
        <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">TinyFish Internship Finder</h1>
            <p className="text-xs text-slate-500">
              Live web discovery, verification, and profile-sensitive ranking
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-slate-500 mr-1">Demo Presets:</span>
            {Object.entries(PROFILE_PRESETS).map(([key, p]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className={`rounded border px-2.5 py-1 font-medium ${
                  presetKey === key
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 p-4 space-y-4">
        <SearchForm form={form} setForm={setForm} onSubmit={handleSearch} isRunning={isRunning} />

        {submitError && (
          <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800 no-print">
            {submitError}
          </div>
        )}

        <ProgressPanel job={job} />

        {job && (
          <div className="space-y-3">
            <CoverageBanner coverage={job.source_coverage} />
            <FailedSourcesBanner failedSources={job.failed_sources} />

            {/* P2 Innovation Toolbar */}
            {(job.results || []).length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs no-print">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSkillGap}
                    className="rounded bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
                  >
                    GitHub Skill-Gap Analyzer
                  </button>
                  <button
                    type="button"
                    onClick={() => runCalendarCheck(true, calendarState.icsContent)}
                    className="rounded border border-indigo-300 bg-white px-3 py-1.5 font-medium text-indigo-800 hover:bg-indigo-100"
                  >
                    Check VIT Exam Clashes (2026–27)
                  </button>
                  <label className="cursor-pointer rounded border border-indigo-300 bg-white px-3 py-1.5 font-medium text-indigo-800 hover:bg-indigo-100">
                    Upload .ics Calendar
                    <input type="file" accept=".ics" onChange={handleIcsUpload} className="hidden" />
                  </label>
                </div>
                {calendarState.data && (
                  <span className="text-indigo-900">
                    Loaded {calendarState.data.events_loaded} exam/calendar event(s) • Next free prep
                    date: <strong>{calendarState.data.next_free_prep_date}</strong>
                  </span>
                )}
              </div>
            )}

            <FilterBar
              filters={filters}
              setFilters={setFilters}
              count={filteredResults.length}
              onExportCsv={() => exportCSV(filteredResults)}
              onExportJson={() => exportJSON(filteredResults)}
            />

            {job.state === 'done' && filteredResults.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                No internships matched your current filters or discovery run. Try switching to{' '}
                <strong>Hybrid</strong> or <strong>Discover for me</strong>, broadening your skills, or
                relaxing the filter bar above.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredResults.map((item) => (
                  <InternshipCard
                    key={item.id}
                    item={item}
                    calendarInfo={calendarState.data?.per_internship?.[item.id]}
                    nextPrepDate={calendarState.data?.next_free_prep_date}
                    onTailor={handleTailor}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500 no-print">
        Information is time-stamped. Confirm on the official page before applying.
      </footer>

      <SkillGapModal
        data={skillGapState.data}
        loading={skillGapState.loading}
        error={skillGapState.error}
        onClose={() => setSkillGapState({ loading: false, data: null, error: '' })}
      />

      <TailorModal
        internship={tailorState.internship}
        data={tailorState.data}
        loading={tailorState.loading}
        error={tailorState.error}
        onClose={() =>
          setTailorState({ internship: null, loading: false, data: null, error: '' })
        }
      />
    </div>
  )
}
