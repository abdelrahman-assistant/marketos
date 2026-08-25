'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'


const FAQS = [
  {
    question: 'What data will be deleted?',
    answer:
      'Your account details, profile information, workspace content, drafts, published content records, uploaded media, connected social accounts, and the access tokens associated with them. We may retain limited data where retention is required by law, such as billing records.',
  },
  {
    question: 'How long does deletion take?',
    answer:
      'We review each request to verify the account, then process the deletion within a reasonable timeframe — typically within 30 days of receiving a complete request. We will confirm once the deletion is complete.',
  },
  {
    question: 'Can deleted data be recovered?',
    answer:
      'No. Deletion is permanent and irreversible. If you need anything from your account — such as content or reports — export or save it before submitting a deletion request.',
  },
]

export function DataDeletionFaq() {
  const { t } = useI18n()
  const [open, setOpen] = useState<number | null>(0)

  return (
    <div className="mt-14">
      <h2 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
        {t('Frequently asked questions')}
      </h2>

      <div className="mt-6 space-y-3">
        {FAQS.map((faq, i) => {
          const isOpen = open === i
          return (
            <div
              key={faq.question}
              className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]"
            >
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--color-surface-secondary)]/50"
              >
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {t(faq.question)}
                </span>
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
                    {t(faq.answer)}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
