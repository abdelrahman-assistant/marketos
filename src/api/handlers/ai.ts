import { prisma } from '@/lib/prisma'
import { encryptToken } from '@/lib/crypto'
import { assertSafeBaseUrl, chatComplete } from '@/lib/ai'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import { isAdminUser } from './admin'
import { logAudit } from '../audit'
import type { Handler } from '../rpc'

const MAX_NAME = 80
const MAX_MODELS_PER_PROVIDER = 20
const MAX_PROVIDERS = 5

function clean(v: unknown, max: number, label: string): string {
  const s = typeof v === 'string' ? v.trim() : ''
  if (!s) throw new Error(`${label} is required`)
  if (s.length > max) throw new Error(`${label} is too long`)
  return s
}

/** The AI provider is a platform-level setting: only the platform owner (users.is_admin) may change it. */
async function requirePlatformOwner(ctx: ApiCtx | null) {
  const { user } = requireUserCtx(ctx)
  if (!(await isAdminUser(user.id))) throw new Error('Forbidden')
  return user
}

const PLATFORM = { workspaceId: null } as const

async function ownedProvider(providerId: string) {
  const p = await prisma.aiProvider.findFirst({ where: { id: providerId, ...PLATFORM } })
  if (!p) throw new Error('Provider not found')
  return p
}

export async function getAiState(ctx: ApiCtx | null) {
  await requirePlatformOwner(ctx)
  const providers = await prisma.aiProvider.findMany({
    where: PLATFORM,
    orderBy: { createdAt: 'asc' },
    include: { models: { orderBy: { createdAt: 'asc' } } },
  })
  return {
    providers: providers.map((p) => ({
      id: p.id,
      name: p.name,
      baseUrl: p.baseUrl,
      keyHint: p.keyHint, // last 4 chars only, never the key
      enabled: p.enabled,
      lastStatus: p.lastStatus,
      lastError: p.lastError,
      models: p.models.map((m) => ({ id: m.id, modelId: m.modelId, label: m.label, isDefault: m.isDefault })),
    })),
  }
}

export async function saveAiProvider(
  ctx: ApiCtx | null,
  input: { id?: string; name: string; baseUrl: string; apiKey?: string; enabled?: boolean },
) {
  const owner = await requirePlatformOwner(ctx)
  const name = clean(input?.name, MAX_NAME, 'Name')
  const baseUrl = await assertSafeBaseUrl(clean(input?.baseUrl, 300, 'Base URL'))
  const apiKey = typeof input?.apiKey === 'string' ? input.apiKey.trim() : ''
  if (apiKey.length > 500) throw new Error('API key is too long')
  const enabled = input?.enabled !== false

  if (input?.id) {
    await ownedProvider(input.id)
    await prisma.aiProvider.update({
      where: { id: input.id },
      data: {
        name, baseUrl, enabled, updatedBy: owner.id, lastStatus: null, lastError: null,
        // blank key = keep the stored one
        ...(apiKey ? { secretEnc: encryptToken(apiKey), keyHint: apiKey.slice(-4) } : {}),
      },
    })
    await logAudit({ adminId: owner.id, action: 'update_ai_provider', targetType: 'ai_provider', targetId: input.id, metadata: { name, baseUrl, enabled, keyChanged: !!apiKey } })
    return { id: input.id }
  }
  if (!apiKey) throw new Error('API key is required')
  const count = await prisma.aiProvider.count({ where: PLATFORM })
  if (count >= MAX_PROVIDERS) throw new Error('Provider limit reached')
  const created = await prisma.aiProvider.create({
    data: { workspaceId: null, name, baseUrl, enabled, secretEnc: encryptToken(apiKey), keyHint: apiKey.slice(-4), updatedBy: owner.id },
  })
  await logAudit({ adminId: owner.id, action: 'create_ai_provider', targetType: 'ai_provider', targetId: created.id, metadata: { name, baseUrl, enabled } })
  return { id: created.id }
}

export async function deleteAiProvider(ctx: ApiCtx | null, providerId: string) {
  const owner = await requirePlatformOwner(ctx)
  await ownedProvider(providerId)
  await prisma.aiProvider.delete({ where: { id: providerId } })
  await logAudit({ adminId: owner.id, action: 'delete_ai_provider', targetType: 'ai_provider', targetId: providerId })
}

export async function addAiModel(ctx: ApiCtx | null, providerId: string, input: { modelId: string; label?: string }) {
  const owner = await requirePlatformOwner(ctx)
  await ownedProvider(providerId)
  const modelId = clean(input?.modelId, 200, 'Model id')
  const label = (typeof input?.label === 'string' && input.label.trim()) || modelId
  if (label.length > MAX_NAME * 2) throw new Error('Label is too long')
  const count = await prisma.aiModel.count({ where: { providerId } })
  if (count >= MAX_MODELS_PER_PROVIDER) throw new Error('Model limit reached')
  const hasDefault = await prisma.aiModel.count({ where: { isDefault: true, provider: PLATFORM } })
  await prisma.aiModel.create({ data: { providerId, modelId, label, isDefault: hasDefault === 0 } })
  await logAudit({ adminId: owner.id, action: 'add_ai_model', targetType: 'ai_provider', targetId: providerId, metadata: { modelId, label } })
}

export async function removeAiModel(ctx: ApiCtx | null, modelRowId: string) {
  const owner = await requirePlatformOwner(ctx)
  const m = await prisma.aiModel.findFirst({ where: { id: modelRowId, provider: PLATFORM } })
  if (!m) throw new Error('Model not found')
  await prisma.aiModel.delete({ where: { id: m.id } })
  await logAudit({ adminId: owner.id, action: 'remove_ai_model', targetType: 'ai_model', targetId: modelRowId, metadata: { modelId: m.modelId } })
  if (m.isDefault) {
    const next = await prisma.aiModel.findFirst({ where: { provider: PLATFORM }, orderBy: { createdAt: 'asc' } })
    if (next) await prisma.aiModel.update({ where: { id: next.id }, data: { isDefault: true } })
  }
}

export async function setDefaultAiModel(ctx: ApiCtx | null, modelRowId: string) {
  const owner = await requirePlatformOwner(ctx)
  const m = await prisma.aiModel.findFirst({ where: { id: modelRowId, provider: PLATFORM } })
  if (!m) throw new Error('Model not found')
  await prisma.$transaction([
    prisma.aiModel.updateMany({ where: { provider: PLATFORM }, data: { isDefault: false } }),
    prisma.aiModel.update({ where: { id: m.id }, data: { isDefault: true } }),
  ])
  await logAudit({ adminId: owner.id, action: 'set_default_ai_model', targetType: 'ai_model', targetId: modelRowId, metadata: { modelId: m.modelId } })
}

/** One tiny call to confirm key + URL + model work. */
export async function testAiProvider(ctx: ApiCtx | null, providerId: string, modelRowId?: string) {
  await requirePlatformOwner(ctx)
  const p = await ownedProvider(providerId)
  const model = await prisma.aiModel.findFirst({
    where: { providerId, ...(modelRowId ? { id: modelRowId } : {}) },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  })
  if (!model) throw new Error('Add a model first')
  try {
    await chatComplete(p, model.modelId, [{ role: 'user', content: 'Reply with the single word: ok' }], 8)
    await prisma.aiProvider.update({ where: { id: p.id }, data: { lastStatus: 'ok', lastError: null } })
    return { ok: true as const }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Test failed'
    await prisma.aiProvider.update({ where: { id: p.id }, data: { lastStatus: 'error', lastError: msg.slice(0, 300) } })
    return { ok: false as const, error: msg }
  }
}

// ---------------------------------------------------------------------------
// Member-facing AI actions
// ---------------------------------------------------------------------------

const AI_WINDOW_MS = 10 * 60 * 1000
const AI_MAX_CALLS = 20
const aiCalls = new Map<string, number[]>()
function aiAllowed(userId: string): boolean {
  const now = Date.now()
  const log = (aiCalls.get(userId) || []).filter((t) => now - t < AI_WINDOW_MS)
  if (log.length >= AI_MAX_CALLS) { aiCalls.set(userId, log); return false }
  log.push(now)
  aiCalls.set(userId, log)
  if (aiCalls.size > 5000) aiCalls.delete(aiCalls.keys().next().value as string)
  return true
}

async function defaultModel() {
  return prisma.aiModel.findFirst({
    where: { provider: { workspaceId: null, enabled: true } },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    include: { provider: true },
  })
}

/** Lets the editor decide whether to show the AI buttons. Any workspace member. */
export async function getAiAvailable(ctx: ApiCtx | null, workspaceId: string) {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  return { available: !!(await defaultModel()) }
}

/** One row per AI call, so the platform owner can see requests, tokens and cost per workspace. */
async function recordAiUsage(input: {
  workspaceId: string | null
  userId: string | null
  modelId: string
  kind: string
  usage: { input: number; output: number }
}) {
  try {
    await prisma.aiUsage.create({
      data: {
        workspaceId: input.workspaceId,
        userId: input.userId,
        modelId: input.modelId,
        kind: input.kind,
        inputTokens: input.usage.input,
        outputTokens: input.usage.output,
      },
    })
  } catch (e) {
    // usage accounting must never break a user's AI request
    console.error('[ai] usage record failed', e instanceof Error ? e.message : 'error')
  }
}

/** Platform-owner view: totals plus the busiest workspaces. */
export async function getAiUsageStats(ctx: ApiCtx | null) {
  const { user } = requireUserCtx(ctx)
  if (!(await isAdminUser(user.id))) throw new Error('Forbidden')
  const [totals, byWorkspace, recent] = await Promise.all([
    prisma.aiUsage.aggregate({ _count: { _all: true }, _sum: { inputTokens: true, outputTokens: true } }),
    prisma.aiUsage.groupBy({
      by: ['workspaceId'],
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true },
      orderBy: { _count: { workspaceId: 'desc' } },
      take: 10,
    }),
    prisma.aiUsage.count({ where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } }),
  ])

  const ids = byWorkspace.map((row) => row.workspaceId).filter((id): id is string => !!id)
  const names = ids.length
    ? await prisma.workspace.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
    : []
  const nameById = new Map(names.map((w) => [w.id, w.name]))

  return {
    requests: totals._count._all,
    inputTokens: totals._sum.inputTokens ?? 0,
    outputTokens: totals._sum.outputTokens ?? 0,
    last30Days: recent,
    byWorkspace: byWorkspace.map((row) => ({
      workspaceId: row.workspaceId,
      name: row.workspaceId ? (nameById.get(row.workspaceId) || '-') : '-',
      requests: row._count._all,
      inputTokens: row._sum.inputTokens ?? 0,
      outputTokens: row._sum.outputTokens ?? 0,
    })),
  }
}

const MAX_INPUT = 4000

/** Suggest a better title or caption. Returns text only; the client previews it and the user accepts or discards. */
export async function improveText(
  ctx: ApiCtx | null,
  contentId: string,
  input: { field: 'title' | 'caption'; text: string; platform?: string },
) {
  const { user } = requireUserCtx(ctx)
  const content = await prisma.content.findUnique({ where: { id: contentId }, select: { workspaceId: true, assignedTo: true } })
  if (!content) throw new Error('Content not found')
  const { permissions } = await requireWorkspaceAccessCtx(ctx, content.workspaceId)
  const isManager = permissions.includes('content_edit')
  if (!isManager && content.assignedTo !== user.id) throw new Error('Forbidden')
  if (input?.field !== 'title' && input?.field !== 'caption') throw new Error('Invalid field')
  const text = typeof input.text === 'string' ? input.text.trim() : ''
  if (!text) throw new Error('Write something first')
  if (text.length > MAX_INPUT) throw new Error('Text is too long')
  if (!aiAllowed(user.id)) throw new Error('Too many AI requests, try again in a few minutes')
  const m = await defaultModel()
  if (!m) throw new Error('AI is not set up for this workspace')
  const platform = typeof input.platform === 'string' ? input.platform.slice(0, 30) : ''
  const sys = input.field === 'title'
    ? 'You improve social media post titles. Return ONE improved title only, under 80 characters, no quotes, no explanation. Keep the same language as the input and keep the meaning.'
    : `You improve social media captions${platform ? ` for ${platform}` : ''}. Return the improved caption only, no preface, no explanation. Keep the same language, meaning, hashtags and any links. Make it clearer and more engaging without inventing facts.`
  try {
    const out = await chatComplete(m.provider, m.modelId, [
      { role: 'system', content: sys },
      { role: 'user', content: text },
    ], input.field === 'title' ? 60 : 700)
    await recordAiUsage({ workspaceId: content.workspaceId, userId: user.id, modelId: m.modelId, kind: 'improve_text', usage: out.usage })
    return { suggestion: out.text.replace(/^["'“”]+|["'“”]+$/g, '').trim() }
  } catch (e) {
    console.error('[ai] improveText failed', e instanceof Error ? e.message : 'error')
    throw new Error(e instanceof Error ? e.message : 'AI request failed')
  }
}

async function contentForEditor(ctx: ApiCtx | null, contentId: string) {
  const { user } = requireUserCtx(ctx)
  const content = await prisma.content.findUnique({ where: { id: contentId }, select: { workspaceId: true, assignedTo: true } })
  if (!content) throw new Error('Content not found')
  const { permissions } = await requireWorkspaceAccessCtx(ctx, content.workspaceId)
  const isManager = permissions.includes('content_edit')
  if (!isManager && content.assignedTo !== user.id) throw new Error('Forbidden')
}

export async function listContentVersions(ctx: ApiCtx | null, contentId: string) {
  await contentForEditor(ctx, contentId)
  const rows = await prisma.contentVersion.findMany({ where: { contentId }, orderBy: { version: 'desc' }, take: 30 })
  const ids = [...new Set(rows.map((r) => r.createdBy).filter((x): x is string => !!x))]
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, displayName: true } }) : []
  return rows.map((r) => ({
    id: r.id,
    version: r.version,
    title: r.title,
    caption: (r.body as { caption?: string } | null)?.caption ?? '',
    createdAt: r.createdAt.toISOString(),
    by: users.find((u) => u.id === r.createdBy)?.displayName ?? null,
  }))
}

// ---------------------------------------------------------------------------
// Analytics Q&A: the model never touches the database. We compute a fixed set
// of workspace-scoped counts and it only words the answer.
// ---------------------------------------------------------------------------

const CAIRO_OFFSET_MS = 2 * 60 * 60 * 1000
function monthKey(d: Date) {
  const x = new Date(d.getTime() + CAIRO_OFFSET_MS)
  return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}`
}

export async function getAnalyticsFacts(workspaceId: string, onlyUserId: string | null) {
  const where = { workspaceId, deletedAt: null, ...(onlyUserId ? { assignedTo: onlyUserId } : {}) }
  const rows = await prisma.content.findMany({
    where,
    select: { status: true, createdAt: true, publishedAt: true, scheduledAt: true, assignedTo: true },
    take: 20000,
  })
  const byStatus: Record<string, number> = {}
  const createdByMonth: Record<string, number> = {}
  const publishedByMonth: Record<string, number> = {}
  const perMember: Record<string, number> = {}
  for (const r of rows) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1
    const cm = monthKey(r.createdAt)
    createdByMonth[cm] = (createdByMonth[cm] ?? 0) + 1
    if (r.status === 'published') {
      const pm = monthKey(r.publishedAt ?? r.createdAt)
      publishedByMonth[pm] = (publishedByMonth[pm] ?? 0) + 1
    }
    if (r.assignedTo) perMember[r.assignedTo] = (perMember[r.assignedTo] ?? 0) + 1
  }
  const ids = Object.keys(perMember)
  const users = ids.length ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, displayName: true } }) : []
  const assignedPerMember = Object.fromEntries(ids.map((id) => [users.find((u) => u.id === id)?.displayName || 'Member', perMember[id]]))
  const tasksOpen = await prisma.task.count({ where: { workspaceId, status: { not: 'done' }, ...(onlyUserId ? { assignedToId: onlyUserId } : {}) } }).catch(() => null)
  return {
    currentMonth: monthKey(new Date()),
    totalPosts: rows.length,
    postsByStatus: byStatus,
    postsCreatedByMonth: createdByMonth,
    postsPublishedByMonth: publishedByMonth,
    postsAssignedPerMember: assignedPerMember,
    openTasks: tasksOpen,
  }
}

const MAX_QUESTION = 300

export async function askAboutContent(ctx: ApiCtx | null, workspaceId: string, question: string) {
  const { user, permissions } = await requireWorkspaceAccessCtx(ctx, workspaceId)
  const q = typeof question === 'string' ? question.trim() : ''
  if (!q) throw new Error('Ask a question first')
  if (q.length > MAX_QUESTION) throw new Error('Question is too long')
  if (!aiAllowed(user.id)) throw new Error('Too many AI requests, try again in a few minutes')
  const m = await defaultModel()
  if (!m) throw new Error('AI is not set up for this workspace')
  const manager = permissions.includes('analytics')
  const facts = await getAnalyticsFacts(workspaceId, manager ? null : user.id)
  const now = new Date()
  const iso = (d: Date | null) => (d ? new Date(d.getTime() + CAIRO_OFFSET_MS).toISOString().slice(0, 16).replace('T', ' ') : null)
  const recent = await prisma.content.findMany({
    where: { workspaceId, deletedAt: null, ...(manager ? {} : { assignedTo: user.id }) },
    select: { title: true, status: true, platform: true, scheduledAt: true, plannedAt: true, publishedAt: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 60,
  })
  const posts = recent.map((r) => {
    const due = r.scheduledAt ?? r.plannedAt
    const overdue = !!due && due.getTime() < now.getTime() && r.status !== 'published'
    return {
      title: (r.title || '').slice(0, 60),
      status: r.status,
      platform: r.platform,
      scheduledOrPlannedFor: iso(due),
      publishedAt: iso(r.publishedAt),
      created: iso(r.createdAt),
      overdue,
    }
  })
  const answer = await chatComplete(m.provider, m.modelId, [
    {
      role: 'system',
      content:
        'You are the friendly assistant inside MarketOS, a marketing workspace tool. ALWAYS reply in the same language the user writes in (Arabic if they write Arabic, including Egyptian dialect; English if English). Greetings and small talk: reply naturally and briefly, and offer to help with their content. For questions about the workspace, use ONLY the JSON facts provided and never invent numbers or posts. "Late" or "overdue" (متأخر / المتأخرة) means posts whose scheduled or planned time has passed and that are not published; these have overdue=true. When listing posts, name them by title with status and date. If the facts truly do not contain the answer, say so politely in the user\'s language and suggest what you can answer (counts, statuses, late, scheduled and draft posts). Keep answers short and clear. Statuses: draft, in_review, changes_requested, approved, ready, scheduled, published, failed. Times are Cairo time.',
    },
    { role: 'user', content: `Now (Cairo): ${iso(now)}\nFacts:\n${JSON.stringify({ ...facts, posts })}\n\nUser message: ${q}\n\nReply language: ${/[\u0600-\u06FF]/.test(q) ? 'Arabic (Egyptian dialect is fine). Do not answer in English.' : 'English'}` },
  ], 700)
  await recordAiUsage({ workspaceId, userId: user.id, modelId: m.modelId, kind: 'ask', usage: answer.usage })
  return { answer: answer.text, scope: manager ? 'workspace' : 'mine' }
}

export const aiHandlers: Record<string, Handler> = {
  getAiState: getAiState as Handler,
  getAiUsageStats: getAiUsageStats as unknown as Handler,
  saveAiProvider: saveAiProvider as Handler,
  deleteAiProvider: deleteAiProvider as Handler,
  addAiModel: addAiModel as Handler,
  removeAiModel: removeAiModel as Handler,
  setDefaultAiModel: setDefaultAiModel as Handler,
  testAiProvider: testAiProvider as Handler,
  getAiAvailable: getAiAvailable as Handler,
  improveText: improveText as Handler,
  listContentVersions: listContentVersions as Handler,
  askAboutContent: askAboutContent as Handler,
}
