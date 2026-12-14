const STEPS = [
  {
    step: '01',
    title: 'Discover live sources',
    description:
      'Queries real ATS boards, official company career pages, and internship platforms based on your search mode.',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 105.64 5.64a7.5 7.5 0 0011.01 11.01z" />
      </svg>
    ),
  },
  {
    step: '02',
    title: 'Verify against the employer page',
    description:
      'Checks whether the posting is still open, extracts deadlines, stipend, and eligibility, and timestamps the source.',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    step: '03',
    title: 'Rank with matched and missing skills',
    description:
      'Scores every verified role against your skills, degree, and preferences so you see both strengths and gaps clearly.',
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
      </svg>
    ),
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="container-scout py-14 sm:py-16 no-print">
      <div className="max-w-2xl mb-8">
        <span className="scout-pill badge-primary mb-3">How it works</span>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B1B24]">
          Three transparent steps from live web to ranked shortlist
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {STEPS.map((item, idx) => (
          <div
            key={item.step}
            className="scout-card scout-card-lift p-6 space-y-3 fade-up"
            style={{ '--d': `${idx * 0.09}s` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F0FA] text-[#2F7FB5]">
                {item.icon}
              </div>
              <span className="text-xs font-semibold tracking-wider text-[#7D93A5]">{item.step}</span>
            </div>
            <h3 className="text-lg font-semibold text-[#0B1B24]">{item.title}</h3>
            <p className="text-sm leading-relaxed text-[#4A6275]">{item.description}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
