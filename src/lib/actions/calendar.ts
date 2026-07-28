'use server'

import { requireUser } from '@/lib/actions/auth'

const INDUSTRY_SUGGESTIONS: Record<string, { day: string; hour: number }[]> = {
  technology: [
    { day: 'Tuesday', hour: 9 }, { day: 'Wednesday', hour: 10 }, { day: 'Thursday', hour: 8 },
  ],
  healthcare: [
    { day: 'Monday', hour: 10 }, { day: 'Wednesday', hour: 9 }, { day: 'Friday', hour: 11 },
  ],
  education: [
    { day: 'Tuesday', hour: 9 }, { day: 'Thursday', hour: 10 }, { day: 'Saturday', hour: 11 },
  ],
  ecommerce: [
    { day: 'Wednesday', hour: 12 }, { day: 'Friday', hour: 18 }, { day: 'Saturday', hour: 15 },
  ],
  finance: [
    { day: 'Tuesday', hour: 8 }, { day: 'Wednesday', hour: 9 }, { day: 'Thursday', hour: 10 },
  ],
}

const DEFAULT_SUGGESTIONS = [
  { day: 'Wednesday', hour: 12 },
  { day: 'Thursday', hour: 9 },
  { day: 'Saturday', hour: 10 },
]

export interface TimeSuggestion {
  day: string
  hour: number
  label: string
}

export async function getAiTimeSuggestions(workspaceId: string): Promise<TimeSuggestion[]> {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('industry')
    .eq('workspace_id', workspaceId)
    .maybeSingle()

  const industry = (strategy?.industry || '').toLowerCase()
  const slots = INDUSTRY_SUGGESTIONS[industry] || DEFAULT_SUGGESTIONS

  return slots.map((s) => ({
    day: s.day,
    hour: s.hour,
    label: `${s.day} ${s.hour > 12 ? s.hour - 12 : s.hour}${s.hour >= 12 ? 'PM' : 'AM'}`,
  }))
}
