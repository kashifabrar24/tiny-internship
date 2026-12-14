export default function FooterSection({ onRunSearchClick }) {
  const scrollTo = (selector) => {
    const el = document.querySelector(selector)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="mt-12 no-print">
      <section className="container-scout pb-12">
        <div className="rounded-[20px] bg-[#0B1B24] px-6 py-10 sm:px-10 sm:py-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Ready to verify open internships for your stack?
            </h2>
            <p className="text-sm sm:text-base text-white/75">
              Run a live search with your skills and target companies. Every result is time-stamped
              and linked to its original source.
            </p>
          </div>
          <button
            type="button"
            onClick={onRunSearchClick}
            className="btn-primary !bg-white !text-[#0B1B24] hover:!bg-[#E3F0FA] !px-7 !py-3 shrink-0"
          >
            Run a search
          </button>
        </div>
      </section>

      <footer className="border-t border-[rgba(11,27,36,0.08)] bg-white">
        <div className="container-scout py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-base font-semibold text-[#0B1B24]">InternScout</div>
            <p className="text-xs text-[#7D93A5]">
              Information is time-stamped. Confirm on the official page before applying.
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#4A6275]">
            <a
              href="#search"
              onClick={(e) => {
                e.preventDefault()
                scrollTo('#search')
              }}
              className="hover:text-[#0B1B24]"
            >
              Search
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault()
                scrollTo('#how-it-works')
              }}
              className="hover:text-[#0B1B24]"
            >
              How it works
            </a>
            <a
              href="#results"
              onClick={(e) => {
                e.preventDefault()
                scrollTo('#results')
              }}
              className="hover:text-[#0B1B24]"
            >
              Results
            </a>
            <a
              href="#faq"
              onClick={(e) => {
                e.preventDefault()
                scrollTo('#faq')
              }}
              className="hover:text-[#0B1B24]"
            >
              FAQ
            </a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
