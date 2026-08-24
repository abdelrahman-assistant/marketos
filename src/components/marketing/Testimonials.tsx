import { Reveal } from './Reveal'

const TESTIMONIALS = [
  {
    quote:
      'We used to lose a whole afternoon moving ideas between Docs, Sheets and the Meta scheduler. Now an idea goes from planning to published without leaving PortfolioHub.',
    name: 'Sara Design Studio',
    role: 'Freelancer · Demo testimonial',
    initials: 'SD',
  },
  {
    quote:
      'The calendar and the content studio working together changed how our team ships. We review captions inside the editor and schedule in seconds — the button is real.',
    name: 'Alia & Co. Marketing',
    role: 'Marketing Team · Demo testimonial',
    initials: 'AK',
  },
  {
    quote:
      'We manage three clients and two brands. Each workspace stays clean, and approvals happen where the work actually lives — not in a WhatsApp thread.',
    name: 'Mars Agency',
    role: 'Agency · Demo testimonial',
    initials: 'MA',
  },
]

export function Testimonials() {
  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">Testimonials</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
            Built for the people making content happen
          </h2>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 100}>
              <figure className="relative flex h-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)]/30 hover:shadow-[var(--shadow-md)]">
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-5 top-3 font-display text-6xl leading-none text-[var(--color-primary)]/10"
                >
                  &ldquo;
                </span>
                <div className="mb-4 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-accent)]/10 px-2.5 py-1 text-[10px] font-medium text-[var(--color-accent)]">
                    Demo
                  </span>
                  <span className="text-[10px] text-[var(--color-text-muted)]">Placeholder testimonial</span>
                </div>
                <blockquote className="flex-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-[var(--color-border)] pt-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-xs font-semibold text-[var(--color-primary)]">
                    {t.initials}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t.name}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{t.role}</p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}