import { describe, it, expect, vi, beforeEach } from 'vitest'

const state = {
  req: null as null | Record<string, unknown>,
  claimCount: 1,
}
vi.mock('@/lib/prisma', () => ({
  prisma: {
    channelAccessRequest: {
      findUnique: vi.fn(async () => state.req),
      updateMany: vi.fn(async () => ({ count: state.claimCount })),
      update: vi.fn(async () => ({})),
    },
    workspace: { findUnique: vi.fn(async () => ({ ownerId: 'owner1', deletedAt: null, suspendedByAdmin: false, archivedAt: null, name: 'W' })) },
    user: { findUnique: vi.fn(async () => ({ id: 'owner1', suspendedAt: null })) },
    workspaceMember: { findFirst: vi.fn(async () => null) },
  },
}))
vi.mock('@/lib/billing/channels', () => ({ channelConnectPaidUntil: vi.fn(async () => new Date(Date.now() + 1e9)) }))

import { hashToken, newToken, linkFlowBegin, privateAddr, isLinkNetwork } from '@/lib/connect-links'

const baseReq = () => ({ id: 'r1', workspaceId: 'w1', createdBy: 'owner1', network: 'linkedin', tokenHash: 'x', expiresAt: new Date(Date.now() + 3600e3), usedAt: null, revokedAt: null })

beforeEach(() => { state.req = baseReq(); state.claimCount = 1 })

describe('connect link tokens', () => {
  it('are 256-bit url-safe and stored only as a hash', () => {
    const t = newToken()
    expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(hashToken(t)).toMatch(/^[a-f0-9]{64}$/)
    expect(hashToken(t)).not.toContain(t)
    expect(newToken()).not.toBe(t)
  })
  it('only allows the supported networks', () => {
    expect(isLinkNetwork('linkedin_page')).toBe(true)
    expect(isLinkNetwork('x')).toBe(false)
    expect(isLinkNetwork('facebook')).toBe(false)
  })
})

describe('OAuth callback binding', () => {
  const nonce = 'abc123'
  const st = () => ({ r: 'r1', k: hashToken(nonce), w: 'w1' })

  it('is not a link flow without a request id', async () => {
    expect(await linkFlowBegin({ w: 'w1' }, undefined, 'linkedin')).toBeNull()
  })
  it('accepts the right browser nonce and takes the workspace from the stored row', async () => {
    const lf = await linkFlowBegin(st(), nonce, 'linkedin')
    expect(lf?.workspaceId).toBe('w1')
    expect(lf?.userId).toBe('owner1')
  })
  it('rejects a callback from another browser (no or wrong nonce)', async () => {
    await expect(linkFlowBegin(st(), undefined, 'linkedin')).rejects.toThrow()
    await expect(linkFlowBegin(st(), 'other', 'linkedin')).rejects.toThrow()
  })
  it('rejects expired, used, revoked links', async () => {
    state.req = { ...baseReq(), expiresAt: new Date(Date.now() - 1000) }
    await expect(linkFlowBegin(st(), nonce, 'linkedin')).rejects.toThrow()
    state.req = { ...baseReq(), usedAt: new Date() }
    await expect(linkFlowBegin(st(), nonce, 'linkedin')).rejects.toThrow()
    state.req = { ...baseReq(), revokedAt: new Date() }
    await expect(linkFlowBegin(st(), nonce, 'linkedin')).rejects.toThrow()
  })
  it('rejects a different network or a workspace that does not match the row', async () => {
    await expect(linkFlowBegin(st(), nonce, 'mastodon')).rejects.toThrow()
    await expect(linkFlowBegin({ ...st(), w: 'other-workspace' }, nonce, 'linkedin')).rejects.toThrow()
  })
  it('is single use: a second claim loses', async () => {
    state.claimCount = 0
    await expect(linkFlowBegin(st(), nonce, 'linkedin')).rejects.toThrow()
  })
})

describe('SSRF guard', () => {
  it('flags private and local addresses', () => {
    for (const a of ['127.0.0.1', '10.1.2.3', '192.168.0.9', '172.16.5.5', '169.254.169.254', '100.64.0.1', '::1', 'fd00::1']) expect(privateAddr(a)).toBe(true)
    for (const a of ['8.8.8.8', '104.18.2.2']) expect(privateAddr(a)).toBe(false)
  })
})
