import { prisma } from '@/lib/prisma'
import { encryptToken } from '@/lib/crypto'
import { assertSafeBaseUrl, chatComplete } from '@/lib/ai'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceOwnerCtx } from '../guards'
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

async function ownedProvider(workspaceId: string, providerId: string) {
  const p = await prisma.aiProvider.findFirst({ where: { id: providerId, workspaceId } })
  if (!p) throw new Error('Provider not found')
  return p
}

export async function getAiState(ctx: ApiCtx | null, workspaceId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  const providers = await prisma.aiProvider.findMany({
    where: { workspaceId },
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
  workspaceId: string,
  input: { id?: string; name: string; baseUrl: string; apiKey?: string; enabled?: boolean },
) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  const user = requireUserCtx(ctx)
  const name = clean(input?.name, MAX_NAME, 'Name')
  const baseUrl = await assertSafeBaseUrl(clean(input?.baseUrl, 300, 'Base URL'))
  const apiKey = typeof input?.apiKey === 'string' ? input.apiKey.trim() : ''
  if (apiKey.length > 500) throw new Error('API key is too long')
  const enabled = input?.enabled !== false

  if (input?.id) {
    await ownedProvider(workspaceId, input.id)
    await prisma.aiProvider.update({
      where: { id: input.id },
      data: {
        name, baseUrl, enabled, updatedBy: user.user.id, lastStatus: null, lastError: null,
        // blank key = keep the stored one
        ...(apiKey ? { secretEnc: encryptToken(apiKey), keyHint: apiKey.slice(-4) } : {}),
      },
    })
    return { id: input.id }
  }
  if (!apiKey) throw new Error('API key is required')
  const count = await prisma.aiProvider.count({ where: { workspaceId } })
  if (count >= MAX_PROVIDERS) throw new Error('Provider limit reached')
  const created = await prisma.aiProvider.create({
    data: { workspaceId, name, baseUrl, enabled, secretEnc: encryptToken(apiKey), keyHint: apiKey.slice(-4), updatedBy: user.user.id },
  })
  return { id: created.id }
}

export async function deleteAiProvider(ctx: ApiCtx | null, workspaceId: string, providerId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  await ownedProvider(workspaceId, providerId)
  await prisma.aiProvider.delete({ where: { id: providerId } })
}

export async function addAiModel(ctx: ApiCtx | null, workspaceId: string, providerId: string, input: { modelId: string; label?: string }) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  await ownedProvider(workspaceId, providerId)
  const modelId = clean(input?.modelId, 200, 'Model id')
  const label = (typeof input?.label === 'string' && input.label.trim()) || modelId
  if (label.length > MAX_NAME * 2) throw new Error('Label is too long')
  const count = await prisma.aiModel.count({ where: { providerId } })
  if (count >= MAX_MODELS_PER_PROVIDER) throw new Error('Model limit reached')
  const hasDefault = await prisma.aiModel.count({ where: { isDefault: true, provider: { workspaceId } } })
  await prisma.aiModel.create({ data: { providerId, modelId, label, isDefault: hasDefault === 0 } })
}

export async function removeAiModel(ctx: ApiCtx | null, workspaceId: string, modelRowId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  const m = await prisma.aiModel.findFirst({ where: { id: modelRowId, provider: { workspaceId } } })
  if (!m) throw new Error('Model not found')
  await prisma.aiModel.delete({ where: { id: m.id } })
  if (m.isDefault) {
    const next = await prisma.aiModel.findFirst({ where: { provider: { workspaceId } }, orderBy: { createdAt: 'asc' } })
    if (next) await prisma.aiModel.update({ where: { id: next.id }, data: { isDefault: true } })
  }
}

export async function setDefaultAiModel(ctx: ApiCtx | null, workspaceId: string, modelRowId: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  const m = await prisma.aiModel.findFirst({ where: { id: modelRowId, provider: { workspaceId } } })
  if (!m) throw new Error('Model not found')
  await prisma.$transaction([
    prisma.aiModel.updateMany({ where: { provider: { workspaceId } }, data: { isDefault: false } }),
    prisma.aiModel.update({ where: { id: m.id }, data: { isDefault: true } }),
  ])
}

/** One tiny call to confirm key + URL + model work. */
export async function testAiProvider(ctx: ApiCtx | null, workspaceId: string, providerId: string, modelRowId?: string) {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)
  const p = await ownedProvider(workspaceId, providerId)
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

export const aiHandlers: Record<string, Handler> = {
  getAiState: getAiState as Handler,
  saveAiProvider: saveAiProvider as Handler,
  deleteAiProvider: deleteAiProvider as Handler,
  addAiModel: addAiModel as Handler,
  removeAiModel: removeAiModel as Handler,
  setDefaultAiModel: setDefaultAiModel as Handler,
  testAiProvider: testAiProvider as Handler,
}
