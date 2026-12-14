import { useEffect, useMemo, useRef, useState } from 'react'
import {
  analyzeSkillGap,
  checkCalendar,
  getJobStatus,
  startSearch,
  tailorResume,
} from './api'
import CalendarClashDrawer from './components/CalendarClashDrawer'
import CoverageBanner from './components/CoverageBanner'
import FailedSourcesBanner from './components/FailedSourcesBanner'
import FaqSection from './components/FaqSection'
import FilterBar from './components/FilterBar'
import FooterSection from './components/FooterSection'
import HeroSection from './components/HeroSection'
import HowItWorks from './components/HowItWorks'
import InternshipCard from './components/InternshipCard'
import LiveStatsRow from './components/LiveStatsRow'
import Navbar from './components/Navbar'
import ProgressPanel from './components/ProgressPanel'
import SearchForm from './components/SearchForm'
import SessionProfileDrawer from './components/SessionProfileDrawer'
import SkillGapModal from './components/SkillGapModal'
import TailorModal from './components/TailorModal'
import { PROFILE_PRESETS } from './presets'
import { exportCSV, exportJSON } from './utils/exportUtils'
import { downloadAllDeadlinesIcs } from './utils/icsUtils'

export default function App() {
  const [presetKey, setPresetKey] = useState('profile_a')
  const [form, setForm] = useState(() => {
    const base = structuredClone(PROFILE_PRESETS.profile_a)
    const savedResume = sessionStorage.getItem('tinyinternship_resume')
    const savedGithub = sessionStorage.getItem('tinyinternship_github')
    if (savedResume !== null) base.resume_text = savedResume
    if (savedGithub !== null) base.github_username = savedGithub
    return base
  })

  useEffect(() => {
    sessionStorage.setItem('tinyinternship_resume', form.resume_text || '')
    sessionStorage.setItem('tinyinternship_github', form.github_username || '')
  }, [form.resume_text, form.github_username])

  const [job, setJob] = useState(null)
  const [submitError, setSubmitError] = useState('')
  const pollRef = useRef(null)
  const firstInputRef = useRef(null)

  const [filters, setFilters] = useState({
    status: 'all',
    work_mode: 'all',
    source_type: 'all',
    min_score: 0,
  })

  // Top-right session drawers (accessible before first search)
  const [resumeDrawerOpen, setResumeDrawerOpen] = useState(false)
  const [calendarDrawerOpen, setCalendarDrawerOpen] = useState(false)

  // P2 states
  const [skillGapState, setSkillGapState] = useState({ loading: false, data: null, error: '' })
  const [tailorState, setTailorState] = useState({
    internship: null,
    loading: false,
    data: null,
    error: '',
  })
  const [calendarState, setCalendarState] = useState(() => ({
    active: false,
    useVit: true,
    icsContent: '',
    icalUrl: sessionStorage.getItem('tinyinternship_ical_url') || '',
    data: null,
    error: '',
  }))

  useEffect(() => {
    sessionStorage.setItem('tinyinternship_ical_url', calendarState.icalUrl || '')
  }, [calendarState.icalUrl])

  const applyPreset = (key) => {
    setPresetKey(key)
    const next = structuredClone(PROFILE_PRESETS[key])
    const savedResume = sessionStorage.getItem('tinyinternship_resume')
    const savedGithub = sessionStorage.getItem('tinyinternship_github')
    if (savedResume) next.resume_text = savedResume
    if (savedGithub) next.github_username = savedGithub
    setForm(next)
  }

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  const scrollToSearchAndFocus = () => {
    const el = document.getElementById('search')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
    setTimeout(() => {
      firstInputRef.current?.focus({ preventScroll: true })
    }, 350)
  }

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
            if (updated.state === 'done' && (updated.results || []).length > 0) {
              checkCalendar({
                job_id: updated.job_id,
                use_vit_preset: calendarState.useVit,
                ics_content: calendarState.icsContent || null,
                ical_url: calendarState.icalUrl?.trim() || null,
              })
                .then((calData) =>
                  setCalendarState((c) => ({ ...c, active: true, data: calData, error: '' }))
                )
                .catch(() => {})
            }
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

  const runCalendarCheck = async (
    useVit = calendarState.useVit,
    icsText = calendarState.icsContent,
    icalUrl = calendarState.icalUrl
  ) => {
    if (!job?.job_id) return
    try {
      const data = await checkCalendar({
        job_id: job.job_id,
        use_vit_preset: useVit,
        ics_content: icsText || null,
        ical_url: icalUrl?.trim() || null,
      })
      setCalendarState((c) => ({
        ...c,
        active: true,
        useVit,
        icsContent: icsText,
        icalUrl: icalUrl ?? c.icalUrl,
        data,
        error: '',
      }))
    } catch (err) {
      setCalendarState((c) => ({ ...c, error: err.message }))
    }
  }

  const handleIcsUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    if (job?.job_id && (job.results || []).length > 0) {
      runCalendarCheck(calendarState.useVit, text, calendarState.icalUrl)
    } else {
      setCalendarState((c) => ({ ...c, icsContent: text, error: '' }))
    }
  }

  const isRunning = job?.state === 'running'
  const hasResume = Boolean((form.resume_text || '').trim() || (form.github_username || '').trim())
  const hasCalendar = Boolean((calendarState.icalUrl || '').trim() || calendarState.icsContent)

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#4A6275]">
      <Navbar
        onOpenResumeModal={() => setResumeDrawerOpen(true)}
        onOpenCalendarModal={() => setCalendarDrawerOpen(true)}
        hasResume={hasResume}
        hasCalendar={hasCalendar}
      />

      <main className="flex-1">
        <HeroSection onFindClick={scrollToSearchAndFocus} />

        <SearchForm
          form={form}
          setForm={setForm}
          onSubmit={handleSearch}
          isRunning={isRunning}
          presets={PROFILE_PRESETS}
          presetKey={presetKey}
          onApplyPreset={applyPreset}
          firstInputRef={firstInputRef}
          hasResume={hasResume}
          hasCalendar={hasCalendar}
          onOpenResumeModal={() => setResumeDrawerOpen(true)}
          onOpenCalendarModal={() => setCalendarDrawerOpen(true)}
        />

        {submitError && (
          <div className="container-scout mt-6 no-print">
            <div className="rounded-[14px] border border-[#C9453F]/25 bg-[#FCEAE9] px-5 py-3.5 text-sm font-medium text-[#C9453F]">
              {submitError}
            </div>
          </div>
        )}

        <LiveStatsRow job={job} />

        {job ? (
          <section className="container-scout py-4 space-y-5">
            <ProgressPanel job={job} />

            <CoverageBanner coverage={job.source_coverage} />
            <FailedSourcesBanner failedSources={job.failed_sources} />

            {(job.results || []).length > 0 && (
              <div className="scout-panel p-4 flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSkillGap}
                    className="btn-primary !py-2 !px-4 !text-xs"
                  >
                    GitHub Skill-Gap &amp; Repo Review
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarDrawerOpen(true)}
                    className="btn-secondary !py-2 !px-4 !text-xs"
                  >
                    Calendar &amp; Exam Clashes
                  </button>
                </div>

                {calendarState.data && (
                  <button
                    type="button"
                    onClick={() => setCalendarDrawerOpen(true)}
                    className="text-xs font-medium text-[#2F7FB5] hover:underline cursor-pointer"
                  >
                    Checked {calendarState.data.events_loaded} calendar event(s) · Next free prep:{' '}
                    <strong>{calendarState.data.next_free_prep_date}</strong>
                  </button>
                )}
              </div>
            )}

            <FilterBar
              filters={filters}
              setFilters={setFilters}
              count={filteredResults.length}
              onExportCsv={() => exportCSV(filteredResults)}
              onExportJson={() => exportJSON(filteredResults)}
              onExportAllIcs={() => downloadAllDeadlinesIcs(filteredResults)}
            />

            {job.state === 'done' && filteredResults.length === 0 ? (
              <div className="scout-card p-10 text-center space-y-2">
                <div className="text-base font-semibold text-[#0B1B24]">
                  No internships match your current filters
                </div>
                <p className="text-sm text-[#4A6275] max-w-md mx-auto">
                  Try switching to <strong>Hybrid</strong> or <strong>Discover for me</strong>,
                  broadening your skills, or relaxing the filter chips and score slider above.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredResults.map((item, idx) => (
                  <InternshipCard
                    key={item.id}
                    item={item}
                    index={idx}
                    calendarInfo={calendarState.data?.per_internship?.[item.id]}
                    nextPrepDate={calendarState.data?.next_free_prep_date}
                    onTailor={handleTailor}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          <div id="results" className="container-scout pt-10 no-print">
            <div className="scout-panel px-6 py-8 text-center space-y-1.5">
              <div className="text-sm font-semibold text-[#0B1B24]">
                No live search run yet
              </div>
              <p className="text-xs sm:text-sm text-[#7D93A5]">
                Optionally upload your Resume PDF or link Google Calendar in the top-right corner,
                then click <strong>Find Internships</strong> above to discover and verify live openings.
              </p>
            </div>
          </div>
        )}

        <HowItWorks />
        <FaqSection />
      </main>

      <FooterSection onRunSearchClick={scrollToSearchAndFocus} />

      <SessionProfileDrawer
        open={resumeDrawerOpen}
        form={form}
        setForm={setForm}
        onClose={() => setResumeDrawerOpen(false)}
      />

      <CalendarClashDrawer
        open={calendarDrawerOpen}
        calendarState={calendarState}
        setCalendarState={setCalendarState}
        results={job?.results || []}
        onClose={() => setCalendarDrawerOpen(false)}
        onRunVitCheck={() =>
          runCalendarCheck(calendarState.useVit, calendarState.icsContent, calendarState.icalUrl)
        }
        onUploadIcs={handleIcsUpload}
      />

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
