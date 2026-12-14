import { useState } from 'react'

const FAQS = [
  {
    q: 'What does InternScout do?',
    a: 'InternScout searches live web sources for student internships, checks the posting page to verify whether applications appear open or closed, and ranks listings against your skills, degree, and optional preferences. It is strictly read-only and never logs in, registers, or applies on your behalf.',
  },
  {
    q: 'Where do the listings come from?',
    a: 'Depending on the search mode you choose, InternScout queries live employer ATS boards (such as Greenhouse, Lever, Ashby, or SmartRecruiters), official company career pages, and public internship platforms. Every result card shows the source domain, retrieval timestamp, and all source URLs.',
  },
  {
    q: 'How are the match score and confidence computed?',
    a: 'The match score (0–100) reflects how closely a listing’s required skills, role title, and optional preferences align with your profile, and is capped at 40 if your degree or graduation year does not meet eligibility. Confidence (0–100%) is a deterministic score based on source authority (employer ATS or official career site), whether an explicit apply link and deadline were found, and live open-status verification.',
  },
  {
    q: 'Why do some sources fail or get skipped?',
    a: 'Some career portals block automated requests, require login (such as LinkedIn), time out, or render content in ways that cannot be verified. Instead of hiding those gaps, InternScout lists every skipped domain and reason in the source-coverage banner.',
  },
  {
    q: 'What happens to my resume, GitHub username, and calendar link?',
    a: 'Your profile inputs, uploaded PDF resume text, GitHub username, and Google Calendar iCal URL are kept strictly in your browser session (sessionStorage) so you do not have to re-upload them during your session. Nothing is saved to a server database.',
  },
]

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0)

  return (
    <section id="faq" className="container-scout py-14 sm:py-16 no-print">
      <div className="max-w-2xl mb-8">
        <span className="scout-pill badge-primary mb-3">FAQ</span>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1B24]">
          How InternScout works, honestly
        </h2>
      </div>

      <div className="space-y-3 max-w-3xl">
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx
          return (
            <div key={item.q} className="scout-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left cursor-pointer hover:bg-[#F7FAFD] transition-colors"
              >
                <span className="text-sm sm:text-base font-semibold text-[#0B1B24]">{item.q}</span>
                <svg
                  className={`h-4 w-4 shrink-0 text-[#7D93A5] transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {isOpen && (
                <div className="px-6 pb-5 pt-1 text-sm leading-relaxed text-[#4A6275] border-t border-[rgba(11,27,36,0.06)]">
                  {item.a}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
