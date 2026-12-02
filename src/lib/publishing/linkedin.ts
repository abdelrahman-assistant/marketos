import { randomBytes } from 'crypto'
import { prisma } from '@/lib/prisma'
import { PublishError } from './types'

/**
 * LinkedIn native provider.
 *
 * OAuth: "Sign In with LinkedIn using OpenID Connect" (openid profile email)
 * plus "Share on LinkedIn" (w_member_social). Publishing uses the current
 * Posts API (/rest/posts); images go through /rest/images?action=initializeUpload.
 *
 * Credentials: system_settings `social.linkedin` { clientId, clientSecret },
 * env fallback LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET.
 */

export const LINKEDIN_SCOPES = 'openid profile email w_member_social'
export const LINKEDIN_ORG_SCOPES = 'w_organization_social rw_organization_admin'

const redirectUri = () => `${(process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')}/api/social/linkedin/callback`

export async function linkedinCreds(): Promise<{ clientId: string; clientSecret: string; orgScopes: boolean } | null> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.linkedin' } })
  const v = (row?.value ?? {}) as { clientId?: string; clientSecret?: string; orgScopes?: boolean }
  const clientId = String(v.clientId || process.env.LINKEDIN_CLIENT_ID || '')
  const clientSecret = String(v.clientSecret || process.env.LINKEDIN_CLIENT_SECRET || '')
  return clientId && clientSecret ? { clientId, clientSecret, orgScopes: v.orgScopes === true } : null
}

async function lfetch(url: string, init: RequestInit = {}, timeoutMs = 20000) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal, redirect: 'error' })
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { res, body }
  } catch (e) {
    throw new PublishError(e instanceof Error && e.name === 'AbortError' ? 'Request timed out' : 'Could not reach LinkedIn', true)
  } finally {
    clearTimeout(timer)
  }
}

export async function linkedinAuthorizeUrl(userId: string, workspaceId: string, extra: Record<string, string> = {}): Promise<string> {
  const c = await linkedinCreds()
  if (!c) throw new Error('LinkedIn is not set up by the platform owner yet')
  const state = randomBytes(24).toString('hex')
  await prisma.oauthKv.create({ data: { kind: 'linkedin-state', key: state, value: JSON.stringify({ ...extra, u: userId, w: workspaceId }), expiresAt: new Date(Date.now() + 10 * 60_000) } })
  const scope = c.orgScopes ? `${LINKEDIN_SCOPES} ${LINKEDIN_ORG_SCOPES}` : LINKEDIN_SCOPES
  const q = new URLSearchParams({ response_type: 'code', client_id: c.clientId, redirect_uri: redirectUri(), state, scope })
  return `https://www.linkedin.com/oauth/v2/authorization?${q}`
}

export async function linkedinExchange(state: string, code: string) {
  const row = await prisma.oauthKv.findUnique({ where: { kind_key: { kind: 'linkedin-state', key: state } } })
  await prisma.oauthKv.deleteMany({ where: { kind: 'linkedin-state', key: state } })
  if (!row || (row.expiresAt && row.expiresAt < new Date())) throw new Error('Connection expired, try again')
  const st = JSON.parse(row.value) as { u: string; w: string; r?: string; k?: string }
  const c = await linkedinCreds()
  if (!c) throw new Error('LinkedIn is not set up by the platform owner yet')
  const form = new URLSearchParams({ grant_type: 'authorization_code', code, client_id: c.clientId, client_secret: c.clientSecret, redirect_uri: redirectUri() })
  const { res, body } = await lfetch('https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: form })
  if (!res.ok || !body.access_token) throw new Error('LinkedIn did not return a token')
  const token = String(body.access_token)
  const me = await lfetch('https://api.linkedin.com/v2/userinfo', { headers: { authorization: `Bearer ${token}` } })
  if (!me.res.ok || !me.body.sub) throw new Error('Could not verify the LinkedIn account')
  const orgs = await listAdminedOrganizations(token)
  return { ...st, token, sub: String(me.body.sub), name: String(me.body.name || me.body.email || 'LinkedIn user'), email: String(me.body.email || ''), orgs }
}

/** Organization pages the member admins (requires Community Management API scopes; empty without them). */
export async function listAdminedOrganizations(token: string): Promise<{ id: string; name: string }[]> {
  const headers = {
    authorization: `Bearer ${token}`,
    'LinkedIn-Version': '202611',
    'X-Restli-Protocol-Version': '2.0.0',
  }
  const url = 'https://api.linkedin.com/v2/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED&projection=(elements*(organizationalTarget~(localizedName,id)))'
  const { res, body } = await lfetch(url, { headers })
  if (!res.ok) return []
  const els = (body.elements ?? []) as { organizationalTarget?: string }[]
  const out: { id: string; name: string }[] = []
  const raw = body.elements ?? []
  for (const el of raw as Record<string, unknown>[] as { organizationalTarget?: string; [k: string]: unknown }[]) {
    const urn = String(el.organizationalTarget || '')
    const m = urn.match(/urn:li:organization:(\d+)/)
    if (!m) continue
    const embedded = (el['organizationalTarget~'] ?? {}) as { localizedName?: string }
    out.push({ id: m[1], name: String(embedded.localizedName || `Page ${m[1]}`) })
  }
  void els
  return out
}

const REST_HEADERS = (token: string) => ({
  authorization: `Bearer ${token}`,
  'content-type': 'application/json',
  'LinkedIn-Version': '202611',
  'X-Restli-Protocol-Version': '2.0.0',
})

function classify(res: Response, what: string): never {
  if (res.status === 401 || res.status === 403) throw Object.assign(new PublishError('Reconnect your account'), { reconnect: true })
  if (res.status === 429 || res.status >= 500) throw new PublishError(`LinkedIn is busy, will retry (${what})`, true)
  throw new PublishError(`LinkedIn refused the ${what} (${res.status})`)
}

export async function publishToLinkedIn(secret: { token: string; sub: string; orgId?: string }, jobId: string, text: string, images: { bytes: Buffer; mime: string; name: string }[]) {
  const author = secret.orgId ? `urn:li:organization:${secret.orgId}` : `urn:li:person:${secret.sub}`
  const headers = REST_HEADERS(secret.token)

  const imageUrns: string[] = []
  for (const img of images) {
    const init = await lfetch('https://api.linkedin.com/rest/images?action=initializeUpload', {
      method: 'POST',
      headers,
      body: JSON.stringify({ initializeUploadRequest: { owner: author } }),
    })
    if (!init.res.ok) classify(init.res, 'image upload')
    const val = (init.body.value ?? {}) as { uploadUrl?: string; image?: string }
    if (!val.uploadUrl || !val.image) throw new PublishError('LinkedIn did not accept the image upload')
    const put = await fetch(val.uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': img.mime },
      body: new Uint8Array(img.bytes),
      signal: AbortSignal.timeout(60000),
      redirect: 'error',
    })
    if (!put.ok) classify(put, 'image data')
    imageUrns.push(val.image)
  }

  const payload: Record<string, unknown> = {
    author,
    commentary: text,
    visibility: 'PUBLIC',
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
    distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
  }
  if (imageUrns.length === 1) {
    payload.content = { media: { id: imageUrns[0] } }
  } else if (imageUrns.length > 1) {
    payload.content = { multiImage: { images: imageUrns.map((id) => ({ id })) } }
  }

  const { res, body } = await lfetch('https://api.linkedin.com/rest/posts', { method: 'POST', headers: { ...headers, 'x-linkedin-idempotency-key': jobId }, body: JSON.stringify(payload) }, 30000)
  if (!res.ok) classify(res, 'post')
  const id = String(body.id || res.headers.get('x-restli-id') || '')
  return { id, url: '' }
}
