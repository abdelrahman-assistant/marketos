import type { PublishSlot } from '@/lib/actions/slots'

/** The next `count` slot times (local wall clock of the browser) that are in the future and not already used by a post. */
export function nextFreeSlots(slots: PublishSlot[], taken: string[], count = 3, from = new Date()): Date[] {
  if (!slots.length) return []
  const takenMin = new Set(taken.map((t) => Math.floor(new Date(t).getTime() / 60000)))
  const out: Date[] = []
  for (let d = 0; d < 60 && out.length < count; d++) {
    const base = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d)
    const todays = slots.filter((s) => s.day === base.getDay()).sort((a, b) => a.time.localeCompare(b.time))
    for (const s of todays) {
      const [h, m] = s.time.split(':').map(Number)
      const at = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0)
      if (at.getTime() <= from.getTime() + 60_000) continue
      if (takenMin.has(Math.floor(at.getTime() / 60000))) continue
      out.push(at)
      if (out.length >= count) break
    }
  }
  return out
}
