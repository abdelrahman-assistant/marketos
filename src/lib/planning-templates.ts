import type { ContentType, Platform, PlanningStatus } from '@/types'

export interface PlanningTemplateRow {
  week: string
  platform: Platform
  content_type: ContentType
  topic: string
  goal: string
  content_pillar: string
  campaign: string | null
  cta: string | null
  status: PlanningStatus
  notes: string | null
}

export interface PlanningTemplate {
  id: string
  name: string
  description: string
  emoji: string
  color: string
  rows: PlanningTemplateRow[]
}

const PLATFORM_ROTATION: Platform[] = ['instagram', 'instagram', 'linkedin', 'tiktok', 'facebook', 'x']
const TYPE_ROTATION: ContentType[] = ['post', 'reel', 'carousel', 'story']

function buildRows(
  count: number,
  partial: Partial<PlanningTemplateRow>,
  weeks: string[] = ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
): PlanningTemplateRow[] {
  return Array.from({ length: count }, (_, i) => ({
    week: weeks[i % weeks.length],
    platform: PLATFORM_ROTATION[i % PLATFORM_ROTATION.length],
    content_type: TYPE_ROTATION[i % TYPE_ROTATION.length],
    topic: '',
    goal: 'engagement',
    content_pillar: 'Content',
    campaign: null,
    cta: null,
    status: 'planning',
    notes: null,
    ...partial,
  }))
}

export const PLANNING_TEMPLATES: PlanningTemplate[] = [
  {
    id: 'blank',
    name: 'Empty Sheet',
    description: 'Start from scratch with a clean planning sheet.',
    emoji: '📄',
    color: '#64748B',
    rows: [],
  },
  {
    id: 'monthly',
    name: 'Monthly Content Plan',
    description: 'A full month of content across platforms, week by week.',
    emoji: '🗓️',
    color: '#7C3AED',
    rows: buildRows(8, {
      content_pillar: 'Content',
      goal: 'engagement',
      notes: 'Draft the topic, hook and CTA for this post.',
    }),
  },
  {
    id: 'campaign',
    name: 'Campaign Plan',
    description: 'Plan a full marketing campaign across channels.',
    emoji: '🚀',
    color: '#2563EB',
    rows: buildRows(8, {
      campaign: 'Campaign',
      content_pillar: 'Campaign',
      goal: 'conversion',
      cta: 'Learn more',
    }),
  },
  {
    id: 'launch',
    name: 'Product Launch',
    description: 'Tease, launch and follow up on a new product.',
    emoji: '✨',
    color: '#059669',
    rows: buildRows(6, {
      campaign: 'Product Launch',
      content_pillar: 'Launch',
      goal: 'conversion',
      cta: 'Shop now',
      notes: 'Teaser → reveal → launch → social proof → FAQ.',
    }),
  },
  {
    id: 'holiday',
    name: 'Holiday Campaign',
    description: 'Holiday-themed content with festive offers.',
    emoji: '🎄',
    color: '#DC2626',
    rows: buildRows(6, {
      campaign: 'Holiday Campaign',
      content_pillar: 'Holiday',
      goal: 'conversion',
      cta: 'Shop the sale',
    }),
  },
  {
    id: 'evergreen',
    name: 'Evergreen Content',
    description: 'Always-relevant content that performs all year.',
    emoji: '🌿',
    color: '#0D9488',
    rows: buildRows(8, {
      content_pillar: 'Evergreen',
      goal: 'awareness',
      cta: 'Save this post',
    }),
  },
]
