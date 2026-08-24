'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Reveal } from './Reveal'

const FAQS = [
  {
    question: 'What is PortfolioHub?',
    answer:
      'PortfolioHub is an operating system for content teams. It replaces Google Docs, Google Sheets, Notion, Canva and Meta Business Suite with one connected workflow for strategy, planning, creation, scheduling and publishing.',
  },
  {
    question: 'Do I still need Google Docs, Sheets or Notion?',
    answer:
      'No. Strategy documents, monthly plans, statuses and approvals all live inside PortfolioHub. Your team works from one source of truth instead of juggling tabs.',
  },
  {
    question: 'Which platforms can I publish to?',
    answer:
      'PortfolioHub publishes directly to Facebook and Instagram, with more platforms on the way. Every post is prepared in the Content Studio and scheduled from the calendar.',
  },
  {
    question: 'Can my clients and teammates join?',
    answer:
      'Yes. Each workspace has its own team with admin, manager and employee roles. Managers run operations and clients can review without ever needing a second tool.',
  },
  {
    question: 'Is the Free plan really free?',
    answer:
      'Yes — no credit card required. The Free plan includes one workspace, 30 posts per month and manual publishing. Upgrade to Pro for unlimited posts, five workspaces and scheduled publishing.',
  },
  {
    question: 'How does AI fit in?',
    answer:
      'The AI assistant writes captions, hooks and hashtags that match your brand voice, drafts strategy sections and suggests improvements — right where you create.',
  },
  {
    question: 'Can I cancel anytime?',
    answer:
      'Absolutely. Plans are monthly, there are no contracts, and you can downgrade back to Free whenever you like. Your content is always yours.',
  },
]

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">FAQ</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          Frequently asked questions
        </h2>
      </Reveal>

      <div className="mt-12 space-y-3">
        {FAQS.map((faq, i) => {
          const isOpen = open === i
          return (
            <Reveal key={faq.question} delay={i * 50}>
              <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--color-surface-secondary)]/50"
                >
                  <span className="text-sm font-semibold text-[var(--color-text-primary)]">{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                    isOpen ? '[grid-template-rows:1fr]' : '[grid-template-rows:0fr]'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="border-t border-[var(--color-border)] px-5 py-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}