'use server'

import { revalidatePath } from 'next/cache'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { createAdminClient } from '@/lib/supabase/server'
import { generateAiSuggestions } from '@/lib/ai/service'
import type { SwotCard, SwotCategory, SwotPriority } from '@/types'

const CATEGORIES: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']
const PRIORITIES: SwotPriority[] = ['low', 'medium', 'high']
const TITLE_MAX = 120
const DESCRIPTION_MAX = 2000
const NOTES_MAX = 2000
const TAGS_MAX = 10
const TAG_MAX = 30

const SWOT_CATEGORY_LABELS: Record<SwotCategory, string> = {
  strengths: 'Strengths',
  weaknesses: 'Weaknesses',
  opportunities: 'Opportunities',
  threats: 'Threats',
}

interface SwotCardInput {
  category: SwotCategory
  title: string
  description: string
  priority: SwotPriority
  owner_id?: string | null
  tags?: string[]
  notes?: string
}

function validateInput(input: SwotCardInput) {
  if (!CATEGORIES.includes(input.category)) {
    throw new Error('Invalid category')
  }
  const title = input.title?.trim()
  if (!title) throw new Error('Title is required')
  if (title.length > TITLE_MAX) throw new Error(`Title must be ${TITLE_MAX} characters or fewer`)
  const description = input.description?.trim() ?? ''
  if (!description) throw new Error('Description is required')
  if (description.length > DESCRIPTION_MAX) throw new Error(`Description must be ${DESCRIPTION_MAX} characters or fewer`)
  if (!PRIORITIES.includes(input.priority)) {
    throw new Error('Priority must be low, medium or high')
  }
  const tags = (input.tags ?? []).map((t) => t.trim()).filter(Boolean)
  if (tags.length > TAGS_MAX) throw new Error(`Add ${TAGS_MAX} tags or fewer`)
  for (const tag of tags) {
    if (tag.length > TAG_MAX) throw new Error(`Tags must be ${TAG_MAX} characters or fewer`)
  }
  const notes = input.notes?.trim() ?? ''
  if (notes.length > NOTES_MAX) throw new Error(`Notes must be ${NOTES_MAX} characters or fewer`)
  return { title, description, tags, notes }
}

export async function listSwotCards(workspaceId: string): Promise<SwotCard[]> {
  const { supabase } = await requireWorkspaceAccess(workspaceId, 'viewer')

  const { data, error } = await supabase
    .from('swot_cards')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('category', { ascending: true })
    .order('order_num', { ascending: true })

  if (error) throw new Error(error.message)
  return (data as SwotCard[]) || []
}

export async function getPublicSwotCards(workspaceId: string): Promise<SwotCard[]> {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
  const { data, error } = await supabase
    .from('swot_cards')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('category', { ascending: true })
    .order('order_num', { ascending: true })

  if (error) throw new Error(error.message)
  return (data as SwotCard[]) || []
}

export async function createSwotCard(workspaceId: string, input: SwotCardInput): Promise<SwotCard> {
  const { supabase, user } = await requireWorkspaceAccess(workspaceId, 'editor')
  const { title, description, tags, notes } = validateInput(input)

  const { data: existing } = await supabase
    .from('swot_cards')
    .select('order_num')
    .eq('workspace_id', workspaceId)
    .eq('category', input.category)
    .is('deleted_at', null)
    .order('order_num', { ascending: false })
    .limit(1)

  const nextOrder = (existing?.[0]?.order_num ?? -1) + 1

  const { data, error } = await supabase
    .from('swot_cards')
    .insert({
      workspace_id: workspaceId,
      category: input.category,
      title,
      description,
      priority: input.priority,
      owner_id: input.owner_id || null,
      tags,
      notes,
      order_num: nextOrder,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/swot')
  return data as SwotCard
}

export async function updateSwotCard(
  cardId: string,
  patch: Partial<SwotCardInput>,
): Promise<SwotCard> {
  const { supabase } = await requireWorkspaceAccessForCard(cardId, 'editor')

  const current = await fetchCard(supabase, cardId)
  const merged = {
    category: patch.category ?? current.category,
    title: patch.title ?? current.title,
    description: patch.description ?? current.description,
    priority: patch.priority ?? current.priority,
    owner_id: patch.owner_id === undefined ? current.owner_id : patch.owner_id,
    tags: patch.tags ?? current.tags,
    notes: patch.notes ?? current.notes,
  }
  const { title, description, tags, notes } = validateInput(merged)

  const { data, error } = await supabase
    .from('swot_cards')
    .update({
      title,
      description,
      priority: merged.priority,
      owner_id: merged.owner_id || null,
      tags,
      notes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', cardId)
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath('/swot')
  return data as SwotCard
}

export async function softDeleteSwotCard(cardId: string) {
  const { supabase } = await requireWorkspaceAccessForCard(cardId, 'editor')

  const { error } = await supabase
    .from('swot_cards')
    .update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', cardId)

  if (error) throw new Error(error.message)
  revalidatePath('/swot')
}

export async function reorderSwotCards(workspaceId: string, category: SwotCategory, orderedIds: string[]) {
  const { supabase } = await requireWorkspaceAccess(workspaceId, 'editor')

  const { data: cards, error: fetchError } = await supabase
    .from('swot_cards')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('category', category)
    .is('deleted_at', null)

  if (fetchError) throw new Error(fetchError.message)
  const knownIds = new Set((cards || []).map((c) => c.id))
  if (orderedIds.some((id) => !knownIds.has(id))) throw new Error('Cannot reorder a card from another board')

  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await supabase
      .from('swot_cards')
      .update({ order_num: i, updated_at: new Date().toISOString() })
      .eq('id', orderedIds[i])
    if (error) throw new Error(error.message)
  }

  revalidatePath('/swot')
}

export async function moveSwotCard(cardId: string, category: SwotCategory) {
  if (!CATEGORIES.includes(category)) throw new Error('Invalid category')
  const { supabase } = await requireWorkspaceAccessForCard(cardId, 'editor')

  const card = await fetchCard(supabase, cardId)
  if (card.category === category) return

  const { data: existing } = await supabase
    .from('swot_cards')
    .select('order_num')
    .eq('workspace_id', card.workspace_id)
    .eq('category', category)
    .is('deleted_at', null)
    .order('order_num', { ascending: false })
    .limit(1)

  const { error } = await supabase
    .from('swot_cards')
    .update({
      category,
      order_num: (existing?.[0]?.order_num ?? -1) + 1,
      updated_at: new Date().toISOString(),
    })
    .eq('id', cardId)

  if (error) throw new Error(error.message)
  revalidatePath('/swot')
}

export async function exportSwotCards(workspaceId: string): Promise<string> {
  const { supabase } = await requireWorkspaceAccess(workspaceId, 'viewer')

  const { data, error } = await supabase
    .from('swot_cards')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('category', { ascending: true })
    .order('order_num', { ascending: true })

  if (error) throw new Error(error.message)
  const cards = (data as SwotCard[]) || []

  const escape = (value: string) => {
    const s = value ?? ''
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const header = 'category,title,description,priority,tags,notes,created_at,updated_at'
  const rows = cards.map((c) =>
    [
      c.category,
      c.title,
      c.description,
      c.priority,
      c.tags.join('; '),
      c.notes,
      c.created_at,
      c.updated_at,
    ]
      .map((v) => escape(v))
      .join(','),
  )

  return [header, ...rows].join('\n')
}

async function fetchCard(supabase: Awaited<ReturnType<typeof requireWorkspaceAccess>>['supabase'], cardId: string): Promise<SwotCard> {
  const { data, error } = await supabase
    .from('swot_cards')
    .select('*')
    .eq('id', cardId)
    .is('deleted_at', null)
    .maybeSingle()

  if (error || !data) throw new Error('Card not found')
  return data as SwotCard
}

async function requireWorkspaceAccessForCard(cardId: string, minRole: 'editor') {
  const { requireUser } = await import('@/lib/actions/auth')
  const { supabase, user } = await requireUser()
  const card = await fetchCard(supabase, cardId)
  await requireWorkspaceAccess(card.workspace_id, minRole)
  return { supabase, user, card }
}

type AdminStrategyDoc = {
  type: 'doc'
  content: Record<string, unknown>[]
}

function heading(level: number, text: string): Record<string, unknown> {
  return {
    type: 'heading',
    attrs: { level },
    content: [{ type: 'text', text }],
  }
}

function paragraph(text: string): Record<string, unknown> {
  return {
    type: 'paragraph',
    content: [{ type: 'text', text }],
  }
}

function bulletList(items: string[]): Record<string, unknown> {
  return {
    type: 'bulletList',
    content: items.map((text) => ({
      type: 'listItem',
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    })),
  }
}

export interface GenerateStrategyResult {
  strategyId: string
  title: string
}

export async function generateStrategyFromSwot(workspaceId: string): Promise<GenerateStrategyResult> {
  const { supabase, user } = await requireWorkspaceAccess(workspaceId, 'editor')

  const { data: cardsData, error } = await supabase
    .from('swot_cards')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('category', { ascending: true })
    .order('order_num', { ascending: true })

  if (error) throw new Error(error.message)
  const cards = (cardsData as SwotCard[]) || []

  const byCategory = new Map<SwotCategory, SwotCard[]>()
  for (const cat of CATEGORIES) byCategory.set(cat, cards.filter((c) => c.category === cat))

  for (const cat of CATEGORIES) {
    if ((byCategory.get(cat) ?? []).length === 0) {
      throw new Error('Add at least one card to each of the four boards before generating')
    }
  }

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name')
    .eq('id', workspaceId)
    .single()

  const workspaceName = (workspace as { name?: string } | null)?.name || 'Your Brand'
  const title = `Brand Strategy — ${workspaceName}`

  const doc: AdminStrategyDoc = {
    type: 'doc',
    content: [
      heading(1, title),
      paragraph(`Generated from the SWOT analysis on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}.`),
      heading(2, 'SWOT Summary'),
      ...CATEGORIES.map((cat) => [
        heading(2, SWOT_CATEGORY_LABELS[cat]),
        bulletList(
          (byCategory.get(cat) ?? []).map((c) => {
            const meta = [`Priority: ${c.priority}`, ...c.tags].join(' · ')
            return `${c.title} — ${c.description} (${meta})`
          }),
        ),
      ]).flat(),
      heading(2, 'Strategic Focus'),
      bulletList([
        'Leverage top strengths to capture the opportunities identified.',
        'Address the highest-priority weaknesses before they turn into threats.',
        'Assign an owner and deadline for each priority action in Planning.',
        'Review this strategy monthly against the SWOT board and update both.',
      ]),
    ],
  }

  const summaryText = cards
    .map((c) => `[${SWOT_CATEGORY_LABELS[c.category]}] ${c.title}: ${c.description} (priority: ${c.priority})`)
    .join('\n')

  let aiNotes: string[] | null = null
  try {
    const ai = await generateAiSuggestions({
      brandContext: '',
      contentDraft: summaryText,
      title: title,
      platform: 'strategy',
      actionType: 'strategy',
    })
    aiNotes = ai.suggestions
  } catch {
    aiNotes = null
  }

  if (aiNotes && aiNotes.length > 0) {
    doc.content.push(heading(2, 'AI Insights'))
    doc.content.push(bulletList(aiNotes))
  }

  const metadata: Record<string, unknown> = user.user_metadata ?? {}
  const displayName =
    (metadata.display_name as string) ||
    (metadata.full_name as string) ||
    user.email?.split('@')[0] ||
    'Owner'

  const admin = createAdminClient()
  const { data: inserted, error: insertError } = await admin
    .from('strategy')
    .insert({
      workspace_id: workspaceId,
      title,
      content: doc as unknown as Record<string, unknown>,
      status: 'draft',
      emoji: '🎯',
      tags: ['swot'],
      description: 'Generated from SWOT analysis',
      created_by: user.id,
      created_by_name: displayName,
    })
    .select('id')
    .single()

  if (insertError) throw new Error(insertError.message)

  revalidatePath('/strategy')
  return { strategyId: (inserted as { id: string }).id, title }
}
