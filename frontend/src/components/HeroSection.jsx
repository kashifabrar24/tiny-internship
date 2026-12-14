export default function HeroSection({ onFindClick }) {
  return (
    <section className="hero-bg pt-12 pb-22 sm:pt-16 sm:pb-24 no-print">
      <div className="container-scout">
        <div className="mx-auto max-w-3xl text-center space-y-5">
          <h1 className="hero-headline fade-up" style={{ '--d': '0s' }}>
            Find internships
            <br />
            that actually fit
            <br />
            and are still open.
          </h1>

          <p
            className="mx-auto max-w-2xl text-base sm:text-lg leading-relaxed text-[#4A6275] fade-up"
            style={{ '--d': '0.09s' }}
          >
            InternScout searches live company career pages and ATS boards, verifies whether roles are
            still accepting applicants, and ranks every match against your real skills.
          </p>

          <div
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-1 fade-up"
            style={{ '--d': '0.18s' }}
          >
            <button type="button" onClick={onFindClick} className="btn-primary !py-3 !px-7 text-base">
              Start search
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <span className="text-sm font-medium text-[#4A6275]">
              Read-only. Time-stamped. Sources shown.
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
