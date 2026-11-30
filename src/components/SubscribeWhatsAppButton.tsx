'use client'

import Link from 'next/link'
import { useI18n } from '@/components/I18nProvider'

export interface SubscribeWhatsAppButtonProps {
  billingCycle: 'monthly' | 'annual'
  isLoggedIn: boolean
  className?: string
  /** From SystemSetting — never hardcoded */
  whatsappNumber: string
  monthlyPrice: string
  annualPrice: string
  annualSavings: string
  userName?: string
  userEmail?: string
  label?: string
}

function buildWhatsAppUrl(props: SubscribeWhatsAppButtonProps): string {
  const number = (props.whatsappNumber || '').replace(/\D/g, '')
  const name = (props.userName || '').trim() || '—'
  const email = (props.userEmail || '').trim() || '—'
  const text =
    props.billingCycle === 'monthly'
      ? `السلام عليكم، أنا مهتم بالاشتراك في خطة Pro الشهرية (${props.monthlyPrice} ج.م/شهر) في MarketOS. اسمي: ${name} - إيميلي: ${email}`
      : `السلام عليكم، أنا مهتم بالاشتراك في خطة Pro السنوية (${props.annualPrice} ج.م/سنة - وفّر ${props.annualSavings}%) في MarketOS. اسمي: ${name} - إيميلي: ${email}`
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

export function SubscribeWhatsAppButton(props: SubscribeWhatsAppButtonProps) {
  const { t } = useI18n()
  const { isLoggedIn, className = '', label = t('اشترك الآن عبر واتساب ←') } = props

  const baseClassName = `inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] px-6 py-3 text-sm font-medium transition-all active:translate-y-px bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-hover)] text-white shadow-[0_8px_24px_rgba(0,102,204,0.25)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.35)] ${className}`

  if (!isLoggedIn) {
    return (
      <Link href="/register?redirect=/workspace" className={baseClassName}>
        {label}
      </Link>
    )
  }

  return (
    <a href={buildWhatsAppUrl(props)} target="_blank" rel="noopener noreferrer" className={baseClassName}>
      {label}
    </a>
  )
}
