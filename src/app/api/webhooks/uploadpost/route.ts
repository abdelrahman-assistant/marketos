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
