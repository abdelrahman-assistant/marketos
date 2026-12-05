import { prisma } from '@/lib/prisma'

export type BillingCycle = 'monthly' | 'annual'

export interface ProrationBreakdown {
  /** هل يوجد اشتراك مدفوع ساري يمكن احتساب رصيد غير مستخدم منه */
  hasPaidCurrentSub: boolean
  currentPlanName: string | null
  currentPlanPriceEgp: number
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  totalDays: number
  remainingDays: number
  /** قيمة الأيام غير المستخدمة من الخطة الحالية */
  unusedCreditEgp: number
  /** رصيد دائن متاح من إشعارات سابقة لم يُستخدم بعد */
  availableCreditEgp: number
  /** سعر الخطة الجديدة عن الدورة المختارة */
  newPriceEgp: number
  /** ما سيُخصم فعليًا من سعر الخطة الجديدة */
  creditAppliedEgp: number
  /** المطلوب دفعه الآن بعد الخصم */
  netDueEgp: number
}

const DAY_MS = 24 * 60 * 60 * 1000

export function planPrice(plan: { priceEgp: number; priceEgpAnnual: number | null }, cycle: BillingCycle): number {
  if (cycle === 'annual') return plan.priceEgpAnnual ?? plan.priceEgp * 12
  return plan.priceEgp
}

export function periodDays(cycle: BillingCycle): number {
  return cycle === 'annual' ? 365 : 30
}

/** حساب الأيام وقيمة الرصيد غير المستخدم — دالة نقية ليسهل اختبارها. */
export function computeUnusedCredit(opts: {
  priceEgp: number
  startedAt: Date | null
  expiresAt: Date | null
  now: Date
}): { totalDays: number; remainingDays: number; unusedCreditEgp: number } {
  const { priceEgp, startedAt, expiresAt, now } = opts
  if (!expiresAt || !startedAt || priceEgp <= 0) {
    return { totalDays: 0, remainingDays: 0, unusedCreditEgp: 0 }
  }
  const totalDays = Math.max(1, Math.round((expiresAt.getTime() - startedAt.getTime()) / DAY_MS))
  const remainingMs = expiresAt.getTime() - now.getTime()
  const remainingDays = remainingMs <= 0 ? 0 : Math.min(totalDays, Math.ceil(remainingMs / DAY_MS))
  const unusedCreditEgp = Math.max(0, Math.round((priceEgp * remainingDays) / totalDays))
  return { totalDays, remainingDays, unusedCreditEgp }
}

export async function getAvailableCreditEgp(userId: string): Promise<number> {
  const notes = await prisma.creditNote.findMany({
    where: { userId, deletedAt: null },
    select: { amountEgp: true, usedEgp: true },
  })
  return notes.reduce((sum, n) => sum + Math.max(0, n.amountEgp - n.usedEgp), 0)
}

/**
 * استهلاك رصيد دائن متاح (الأقدم أولًا) حتى المبلغ المطلوب.
 * يعيد المبلغ الذي تم خصمه فعلًا. يجب أن يُستدعى داخل transaction.
 */
export async function consumeCredit(
  tx: {
    creditNote: {
      findMany: (args: unknown) => Promise<Array<{ id: string; amountEgp: number; usedEgp: number }>>
      update: (args: unknown) => Promise<unknown>
    }
  },
  userId: string,
  amountEgp: number,
): Promise<number> {
  if (amountEgp <= 0) return 0
  const notes = await tx.creditNote.findMany({
    where: { userId, deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true, amountEgp: true, usedEgp: true },
  })
  let left = amountEgp
  let applied = 0
  for (const note of notes) {
    if (left <= 0) break
    const free = Math.max(0, note.amountEgp - note.usedEgp)
    if (free <= 0) continue
    const take = Math.min(free, left)
    await tx.creditNote.update({ where: { id: note.id }, data: { usedEgp: note.usedEgp + take } })
    applied += take
    left -= take
  }
  return applied
}

/** معاينة التقسيط قبل تنفيذ تغيير الخطة. */
export async function getProrationPreview(
  userId: string,
  planId: string,
  cycle: BillingCycle,
  now: Date = new Date(),
): Promise<{ error?: string; breakdown?: ProrationBreakdown }> {
  const plan = await prisma.plan.findUnique({ where: { id: planId } })
  if (!plan) return { error: 'الخطة غير موجودة' }

  const current = await prisma.subscription.findFirst({
    where: { userId, status: 'active', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    include: { plan: { select: { name: true, priceEgp: true, priceEgpAnnual: true } } },
  })

  const newPriceEgp = planPrice(plan, cycle)
  let breakdown: ProrationBreakdown = {
    hasPaidCurrentSub: false,
    currentPlanName: current?.plan?.name ?? null,
    currentPlanPriceEgp: 0,
    currentPeriodStart: current?.startedAt?.toISOString() ?? null,
    currentPeriodEnd: current?.expiresAt?.toISOString() ?? null,
    totalDays: 0,
    remainingDays: 0,
    unusedCreditEgp: 0,
    availableCreditEgp: await getAvailableCreditEgp(userId),
    newPriceEgp,
    creditAppliedEgp: 0,
    netDueEgp: newPriceEgp,
  }

  // لا نحتسب رصيدًا من اشتراك مجاني أو تجريبي أو منتهٍ أو غير مدفوع.
  const paidCurrent =
    current &&
    current.plan &&
    current.plan.name !== 'free' &&
    (current.amountEgp ?? 0) > 0 &&
    current.expiresAt &&
    current.expiresAt.getTime() > now.getTime()

  if (paidCurrent && current) {
    const unused = computeUnusedCredit({
      priceEgp: current.amountEgp ?? 0,
      startedAt: current.startedAt,
      expiresAt: current.expiresAt,
      now,
    })
    const totalCredit = unused.unusedCreditEgp + breakdown.availableCreditEgp
    const creditAppliedEgp = Math.min(totalCredit, newPriceEgp)
    breakdown = {
      ...breakdown,
      hasPaidCurrentSub: true,
      currentPlanPriceEgp: current.amountEgp ?? 0,
      totalDays: unused.totalDays,
      remainingDays: unused.remainingDays,
      unusedCreditEgp: unused.unusedCreditEgp,
      creditAppliedEgp,
      netDueEgp: Math.max(0, newPriceEgp - creditAppliedEgp),
    }
  } else {
    const creditAppliedEgp = Math.min(breakdown.availableCreditEgp, newPriceEgp)
    breakdown = {
      ...breakdown,
      creditAppliedEgp,
      netDueEgp: Math.max(0, newPriceEgp - creditAppliedEgp),
    }
  }

  return { breakdown }
}
