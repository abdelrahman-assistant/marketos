import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'

export interface SubscriptionSettings {
  whatsappNumber: string
  monthlyPrice: string
  annualPrice: string
  annualSavings: string
  monthlyLabel: string
  annualLabel: string
}

export const SUBSCRIPTION_SETTINGS_DEFAULTS: SubscriptionSettings = {
  whatsappNumber: '201223789179',
  monthlyPrice: '150',
  annualPrice: '999',
  annualSavings: '44',
  monthlyLabel: 'شهري',
  annualLabel: 'سنوي',
}

function extractString(value: unknown, keys: string[], fallback: string): string {
  if (value === null || value === undefined) return fallback
  if (typeof value === 'string' || typeof value === 'number') {
    const s = String(value).trim()
    return s === '' ? fallback : s
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    for (const k of keys) {
      const v = obj[k]
      if (typeof v === 'string' || typeof v === 'number') {
        const s = String(v).trim()
        if (s !== '') return s
      }
    }
  }
  return fallback
}

/**
 * Reads WhatsApp + Pro pricing display settings from SystemSetting.
 * Never hardcodes values — falls back to seed defaults only when a key is missing.
 * Supports both the new UPPER_SNAKE keys and legacy dot-notation keys.
 */
export const getSubscriptionSettings = unstable_cache(
  async (): Promise<SubscriptionSettings> => {
  try {
    const rows = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            'WHATSAPP_NUMBER',
            'PLAN_PRO_MONTHLY_PRICE',
            'PLAN_PRO_ANNUAL_PRICE',
            'PLAN_PRO_ANNUAL_SAVINGS',
            'PLAN_PRO_MONTHLY_LABEL',
            'PLAN_PRO_ANNUAL_LABEL',
            // legacy fallbacks
            'whatsapp.upgrade_number',
            'billing.annual_discount_pct',
          ],
        },
      },
      select: { key: true, value: true },
    })
    const byKey = new Map(rows.map((r) => [r.key, r.value]))

    const rawWhatsapp =
      byKey.get('WHATSAPP_NUMBER') ?? byKey.get('whatsapp.upgrade_number')
    const rawSavings =
      byKey.get('PLAN_PRO_ANNUAL_SAVINGS') ?? byKey.get('billing.annual_discount_pct')

    const whatsappNumber = extractString(rawWhatsapp, ['number', 'value', 'phone'], SUBSCRIPTION_SETTINGS_DEFAULTS.whatsappNumber).replace(
      /\D/g,
      '',
    ) || SUBSCRIPTION_SETTINGS_DEFAULTS.whatsappNumber

    return {
      whatsappNumber,
      monthlyPrice: extractString(
        byKey.get('PLAN_PRO_MONTHLY_PRICE'),
        ['price', 'value', 'amount'],
        SUBSCRIPTION_SETTINGS_DEFAULTS.monthlyPrice,
      ),
      annualPrice: extractString(
        byKey.get('PLAN_PRO_ANNUAL_PRICE'),
        ['price', 'value', 'amount'],
        SUBSCRIPTION_SETTINGS_DEFAULTS.annualPrice,
      ),
      annualSavings: extractString(rawSavings, ['pct', 'percent', 'value'], SUBSCRIPTION_SETTINGS_DEFAULTS.annualSavings),
      monthlyLabel: extractString(
        byKey.get('PLAN_PRO_MONTHLY_LABEL'),
        ['label', 'value'],
        SUBSCRIPTION_SETTINGS_DEFAULTS.monthlyLabel,
      ),
      annualLabel: extractString(
        byKey.get('PLAN_PRO_ANNUAL_LABEL'),
        ['label', 'value'],
        SUBSCRIPTION_SETTINGS_DEFAULTS.annualLabel,
      ),
    }
  } catch {
    return { ...SUBSCRIPTION_SETTINGS_DEFAULTS }
  }
  },
  ['subscription-settings'],
  { revalidate: 300, tags: ['subscription-settings'] },
)
