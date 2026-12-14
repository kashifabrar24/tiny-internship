import { useState } from 'react'

const NAV_LINKS = [
  { label: 'Search', href: '#search' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Results', href: '#results' },
  { label: 'FAQ', href: '#faq' },
]

export default function Navbar({
  onOpenResumeModal,
  onOpenCalendarModal,
  hasResume,
  hasCalendar,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleNavClick = (href) => {
    setMobileOpen(false)
    const el = document.querySelector(href)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="no-print">
      <div className="bg-[#E3F0FA] text-[#0B1B24] border-b border-[rgba(11,27,36,0.08)]">
        <div className="container-scout py-2 text-center text-xs sm:text-[13px] font-medium text-[#256A99]">
          Read-only &amp; stateless: we find and verify internships. We never log in or apply for you.
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[rgba(11,27,36,0.08)]">
        <div className="container-scout flex h-16 items-center justify-between gap-4">
          <a
            href="#"
            className="text-xl font-semibold tracking-tight text-[#0B1B24] focus-visible:rounded-md"
          >
            InternScout
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4A6275]">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault()
                  handleNavClick(link.href)
                }}
                className="hover:text-[#0B1B24] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Top-right session setup buttons (Resume/GitHub & Google Calendar) */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onOpenResumeModal}
              className="btn-secondary !py-1.5 !px-3.5 !text-xs sm:!text-[13px]"
              title="Upload Resume / LinkedIn PDF & GitHub once for the session"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hasResume ? 'bg-[#1F9D6B]' : 'bg-[#7D93A5]/50'
                }`}
              />
              <span>{hasResume ? 'Resume Ready' : 'Upload Resume'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCalendarModal}
              className="btn-secondary !py-1.5 !px-3.5 !text-xs sm:!text-[13px]"
              title="Connect Google Calendar iCal link or .ics once for the session"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hasCalendar ? 'bg-[#1F9D6B]' : 'bg-[#7D93A5]/50'
                }`}
              />
              <span>{hasCalendar ? 'Calendar Linked' : 'Add Calendar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden inline-flex items-center justify-center rounded-xl border border-[rgba(11,27,36,0.1)] p-2 text-[#0B1B24] hover:bg-[#E3F0FA]"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {mobileOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-[rgba(11,27,36,0.08)] bg-white px-5 py-4 space-y-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault()
                  handleNavClick(link.href)
                }}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-[#4A6275] hover:bg-[#E3F0FA] hover:text-[#0B1B24]"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </header>
    </div>
  )
}
