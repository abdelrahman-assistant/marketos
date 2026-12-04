
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { mapSwotCard as toSwotCard } from '@/lib/mappers'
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

export interface SwotCardInput {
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


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
export async function listSwotCards(ctx: ApiCtx | null, workspaceId: string): Promise<SwotCard[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'viewer')

  const cards = await prisma.swotCard.findMany({ take: 2000,
    where: { workspaceId, deletedAt: null },
    orderBy: [{ category: 'asc' }, { orderNum: 'asc' }],
  })

  return cards.map(toSwotCard)
}

export async function getPublicSwotCards(slug: string): Promise<SwotCard[]> {
  const link = await prisma.sharedLink.findFirst({
    where: { slug: String(slug ?? ''), isActive: true },
    select: { workspaceId: true },
  })
  if (!link) return []
  const workspaceId = link.workspaceId
  const cards = await prisma.swotCard.findMany({ take: 2000,
    where: { workspaceId, deletedAt: null },
    orderBy: [{ category: 'asc' }, { orderNum: 'asc' }],
  })

  return cards.map(toSwotCard)
}

export async function createSwotCard(ctx: ApiCtx | null, workspaceId: string, input: SwotCardInput): Promise<SwotCard> {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'content_edit')
  const { title, description, tags, notes } = validateInput(input)

  const last = await prisma.swotCard.findFirst({
    where: { workspaceId, category: input.category, deletedAt: null },
    orderBy: { orderNum: 'desc' },
  })
  const nextOrder = (last?.orderNum ?? -1) + 1

  const data = await prisma.swotCard.create({
    data: {
      workspaceId,
      category: input.category,
      title,
      description,
      priority: input.priority,
      ownerId: input.owner_id || null,
      tags,
      notes,
      orderNum: nextOrder,
    },
  })
  return toSwotCard(data)
}

export async function updateSwotCard(ctx: ApiCtx | null, 
  cardId: string,
  patch: Partial<SwotCardInput>,
): Promise<SwotCard> {
  await requireWorkspaceAccessForCard(ctx, cardId, 'content_edit')

  const current = await fetchCard(cardId)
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

  const data = await prisma.swotCard.update({
    where: { id: cardId },
    data: {
      title,
      description,
      priority: merged.priority,
      ownerId: merged.owner_id || null,
      tags,
      notes,
      updatedAt: new Date(),
    },
  })
  return toSwotCard(data)
}

export async function softDeleteSwotCard(ctx: ApiCtx | null, cardId: string) {
  await requireWorkspaceAccessForCard(ctx, cardId, 'content_edit')

  await prisma.swotCard.update({
    where: { id: cardId },
    data: { deletedAt: new Date(), updatedAt: new Date() },
  })
}

export async function reorderSwotCards(ctx: ApiCtx | null, workspaceId: string, category: SwotCategory, orderedIds: string[]) {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'content_edit')

  const cards = await prisma.swotCard.findMany({
    where: { workspaceId, category, deletedAt: null },
    select: { id: true },
  })
  const knownIds = new Set(cards.map((c) => c.id))
  if (orderedIds.some((id) => !knownIds.has(id))) throw new Error('Cannot reorder a card from another board')

  for (let i = 0; i < orderedIds.length; i++) {
    await prisma.swotCard.update({
      where: { id: orderedIds[i] },
      data: { orderNum: i, updatedAt: new Date() },
    })
  }
}

export async function moveSwotCard(ctx: ApiCtx | null, cardId: string, category: SwotCategory) {
  if (!CATEGORIES.includes(category)) throw new Error('Invalid category')
  await requireWorkspaceAccessForCard(ctx, cardId, 'content_edit')

  const card = await fetchCard(cardId)
  if (card.category === category) return

  const last = await prisma.swotCard.findFirst({
    where: { workspaceId: card.workspace_id, category, deletedAt: null },
    orderBy: { orderNum: 'desc' },
  })

  await prisma.swotCard.update({
    where: { id: cardId },
    data: {
      category,
      orderNum: (last?.orderNum ?? -1) + 1,
      updatedAt: new Date(),
    },
  })
}

export async function exportSwotCards(ctx: ApiCtx | null, workspaceId: string): Promise<string> {
  await requireWorkspaceAccessCtx(ctx, workspaceId, 'viewer')

  const cards = await prisma.swotCard.findMany({ take: 2000,
    where: { workspaceId, deletedAt: null },
    orderBy: [{ category: 'asc' }, { orderNum: 'asc' }],
  })
  const rows = cards.map(toSwotCard)

  const escape = (value: string) => {
    const s = value ?? ''
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }

  const header = 'category,title,description,priority,tags,notes,created_at,updated_at'
  const csvRows = rows.map((c) =>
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

  return [header, ...csvRows].join('\n')
}

async function fetchCard(cardId: string): Promise<SwotCard> {
  const card = await prisma.swotCard.findFirst({
    where: { id: cardId, deletedAt: null },
  })
  if (!card) throw new Error('Card not found')
  return toSwotCard(card)
}

export async function requireWorkspaceAccessForCard(ctx: ApiCtx | null, cardId: string, minRole: 'content_edit') {
  const { user } = requireUserCtx(ctx)
  const card = await prisma.swotCard.findFirst({
    where: { id: cardId, deletedAt: null },
    select: { workspaceId: true },
  })
  if (!card) throw new Error('Card not found')
  await requireWorkspaceAccessCtx(ctx, card.workspaceId, minRole)
  return { user }
}

export type AdminStrategyDoc = {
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

export async function generateStrategyFromSwot(ctx: ApiCtx | null, workspaceId: string): Promise<GenerateStrategyResult> {
  const { user } = await requireWorkspaceAccessCtx(ctx, workspaceId, 'content_edit')

  const cardsData = await prisma.swotCard.findMany({ take: 2000,
    where: { workspaceId, deletedAt: null },
    orderBy: [{ category: 'asc' }, { orderNum: 'asc' }],
  })
  const cards = cardsData.map(toSwotCard)

  const byCategory = new Map<SwotCategory, SwotCard[]>()
  for (const cat of CATEGORIES) byCategory.set(cat, cards.filter((c) => c.category === cat))

  for (const cat of CATEGORIES) {
    if ((byCategory.get(cat) ?? []).length === 0) {
      throw new Error('Add at least one card to each of the four boards before generating')
    }
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { name: true },
  })
  const workspaceName = workspace?.name || 'Your Brand'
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

  const displayName = user.displayName || user.email?.split('@')[0] || 'Owner'

  const inserted = await prisma.strategy.create({
    data: {
      workspaceId,
      title,
      content: doc as unknown as Prisma.InputJsonValue,
      status: 'draft',
      emoji: '🎯',
      tags: ['swot'],
      description: 'Generated from SWOT analysis',
      createdBy: user.id,
      createdByName: displayName,
      brandName: '',
      industry: '',
      website: '',
      goals: [],
      audience: [],
      brandVoice: [],
      contentPillars: [],
      isComplete: false,
      campaign: '',
      objective: '',
      targetAudience: '',
      primaryPersona: '',
      painPoints: '',
      goalsText: '',
      kpis: '',
      duration: '',
      competitors: [],
      channels: [],
      publishingFrequency: '',
      toneOfVoice: '',
      brandPersonality: '',
      writingStyle: '',
      ctaStyle: '',
      language: '',
      collaborators: [],
    } as unknown as Prisma.StrategyCreateInput,
    select: { id: true },
  })
  return { strategyId: inserted.id, title }
}

export const swotHandlers: Record<string, Handler> = {
  listSwotCards: listSwotCards as unknown as Handler,
  getPublicSwotCards: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getPublicSwotCards) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  createSwotCard: createSwotCard as unknown as Handler,
  updateSwotCard: updateSwotCard as unknown as Handler,
  softDeleteSwotCard: softDeleteSwotCard as unknown as Handler,
  reorderSwotCards: reorderSwotCards as unknown as Handler,
  moveSwotCard: moveSwotCard as unknown as Handler,
  exportSwotCards: exportSwotCards as unknown as Handler,
  generateStrategyFromSwot: generateStrategyFromSwot as unknown as Handler,
}
