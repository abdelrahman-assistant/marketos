import { prisma } from '@/lib/prisma'
import { verifyWebhookSignature } from '@/lib/publishing/uploadpost'

/**
 * Upload-Post result webhook (HMAC-SHA256 in X-Upload-Post-Signature).
 *
 * Their payload carries no job id, so a result is matched to a publish job by the
 * channel (profile:platform, which we store as the channel's externalId) plus the
 * post text. When the match is not unique the event is acknowledged and ignored:
 * marking the wrong client post failed would be worse than a late confirmation.
 */
export async function POST(request: Request) {
  const raw = await request.text()
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.uploadpost' } })
  const secret = String(((row?.value ?? {}) as { webhookSecret?: string }).webhookSecret || '')
  const signature = request.headers.get('x-upload-post-signature') || ''
  if (!secret || !verifyWebhookSignature(raw, signature, secret)) {
    return new Response('invalid signature', { status: 401 })
  }
  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(raw) as Record<string, unknown>
  } catch {
    return new Response('invalid json', { status: 400 })
  }
  const evName = String(payload.event || '').replace('.', '_')
  if (evName === 'social_account_reauth_required') {
    const u = String(payload.profile_username || '')
    const pl = String(payload.platform || '')
    const acc = u && pl ? await prisma.socialAccount.findFirst({ where: { externalId: `${u}:${pl}` }, select: { id: true, workspaceId: true, network: true, handle: true, status: true } }) : null
    if (!acc) return Response.json({ ok: true, unmatched: true })
    if (acc.status === 'reconnect') return Response.json({ ok: true, duplicate: true })
    await prisma.socialAccount.update({ where: { id: acc.id }, data: { status: 'reconnect' } })
    const { alertReconnectNeeded } = await import('@/lib/publishing/worker')
    await alertReconnectNeeded(acc.workspaceId, acc.network, acc.handle)
    return Response.json({ ok: true, reconnect: true })
  }
  if (evName === 'comment_received' || evName === 'dm_received') {
    // The payload shape is not published, so read it defensively and keep a sample for tuning.
    const pick = (o: unknown, ...keys: string[]): string => {
      if (!o || typeof o !== 'object') return ''
      for (const k of keys) {
        const v = (o as Record<string, unknown>)[k]
        if (typeof v === 'string' || typeof v === 'number') return String(v)
      }
      return ''
    }
    const u = String(payload.profile_username || '')
    const pl = String(payload.platform || '')
    await prisma.oauthKv.upsert({ where: { kind_key: { kind: 'uploadpost-webhook-sample', key: evName } }, create: { kind: 'uploadpost-webhook-sample', key: evName, value: raw.slice(0, 4000) }, update: { value: raw.slice(0, 4000) } }).catch(() => null)
    const acc = u && pl ? await prisma.socialAccount.findFirst({ where: { externalId: `${u}:${pl}` }, select: { workspaceId: true } }) : null
    if (!acc) return Response.json({ ok: true, unmatched: true })
    if (evName === 'dm_received') {
      return Response.json({ ok: true, dm: true })
    }
    const data = (payload.data && typeof payload.data === 'object' ? payload.data : payload.comment && typeof payload.comment === 'object' ? payload.comment : payload) as Record<string, unknown>
    const id = pick(data, 'comment_id', 'id')
    const text = pick(data, 'text', 'message', 'content')
    if (!id || !text) return Response.json({ ok: true, ignored: 'shape' })
    const author = pick(data.from ?? data.author ?? data.sender, 'username', 'name', 'display_name') || pick(data, 'author_name', 'username')
    const at = pick(data, 'created_time', 'created_at', 'timestamp')
    await prisma.inboxItem.upsert({
      where: { workspaceId_platform_externalId: { workspaceId: acc.workspaceId, platform: pl, externalId: id } },
      create: { workspaceId: acc.workspaceId, kind: 'comment', platform: pl, platformPostId: pick(data, 'post_id', 'media_id') || null, externalId: id, authorName: author || null, text: text.slice(0, 4000), postedAt: at && !Number.isNaN(Date.parse(at)) ? new Date(at) : new Date() },
      update: {},
    })
    return Response.json({ ok: true, comment: true })
  }
  if (evName !== 'upload_completed') return Response.json({ ok: true, ignored: payload.event })

  const user = String(payload.profile_username || '')
  const platform = String(payload.platform || '')
  const result = (payload.result ?? {}) as { success?: boolean; url?: string; post_id?: string; publish_id?: string; error?: string }
  const text = String(payload.title || payload.caption || '').trim()
  if (!user || !platform) return Response.json({ ok: true, unmatched: true })

  const account = await prisma.socialAccount.findFirst({
    where: { externalId: `${user}:${platform}` },
    select: { id: true, workspaceId: true },
  })
  if (!account) return Response.json({ ok: true, unmatched: true })

  const candidates = await prisma.publishJob.findMany({
    where: { workspaceId: account.workspaceId, accountId: account.id, createdAt: { gte: new Date(Date.now() - 48 * 3600_000) } },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, text: true, status: true, createdBy: true },
  })
  const sameText = text ? candidates.filter((c) => c.text.trim().slice(0, 120) === text.slice(0, 120)) : []
  const target = sameText.length === 1 ? sameText[0] : candidates.length === 1 ? candidates[0] : null
  if (!target) return Response.json({ ok: true, ambiguous: true })

  if (result.success) {
    await prisma.publishJob.update({
      where: { id: target.id },
      data: {
        status: 'published',
        publishedAt: new Date(),
        error: null,
        ...(result.url ? { externalUrl: result.url } : {}),
        ...(result.post_id || result.publish_id ? { externalId: String(result.post_id || result.publish_id) } : {}),
      },
    })
  } else {
    const error = String(result.error || 'Upload-Post reported a failure').slice(0, 500)
    await prisma.publishJob.update({ where: { id: target.id }, data: { status: 'failed', error } })
    // Tell people once: a repeated delivery of the same failure stays quiet.
    if (target.status !== 'failed') {
      const { alertFailure } = await import('@/lib/publishing/worker')
      await alertFailure({ id: target.id, workspaceId: account.workspaceId, createdBy: target.createdBy, text: target.text, provider: platform }, error, /reauth|reconnect|expired|token|unauthor|permission/i.test(error))
    }
  }
  return Response.json({ ok: true })
}
