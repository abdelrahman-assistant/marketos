/**
 * Publishing provider contract. Every provider implements `Publisher`.
 * Switching the active provider is a workspace setting (no code change):
 * the worker resolves the adapter from the registry by provider id.
 */
export type ProviderId = 'bluesky' | 'postiz' | 'meta' | 'uploadpost'

export interface FieldSpec {
  key: string
  label: string
  labelAr: string
  /** secret fields are write-only: stored encrypted, never returned to the client */
  secret: boolean
  required: boolean
  placeholder?: string
  help?: string
  helpAr?: string
}

export interface ProviderSpec {
  id: ProviderId
  name: string
  description: string
  descriptionAr: string
  /** false = adapter is a documented stub, calls are rejected without network I/O */
  implemented: boolean
  /** Postiz schedules natively on its side; others rely on MarketOS' worker. */
  nativeScheduling: boolean
  fields: FieldSpec[]
  docsUrl: string
}

export type ProviderConfig = Record<string, string>

export interface PostInput {
  text: string
  mediaUrls: string[]
  /** only used by providers with nativeScheduling */
  scheduledFor?: Date
  /** Optional extras: a first comment, and Story format (Instagram, Facebook). */
  options?: { firstComment?: string; story?: boolean; settings?: Record<string, string | boolean | number> }
}

export interface PublishResult {
  externalId: string
  externalUrl?: string
}

export interface ConnectionCheck {
  ok: boolean
  account?: string
  error?: string
}

export interface Publisher {
  spec: ProviderSpec
  /** Verify credentials without publishing anything. */
  check(cfg: ProviderConfig): Promise<ConnectionCheck>
  publish(cfg: ProviderConfig, post: PostInput): Promise<PublishResult>
}

export class PublishError extends Error {
  /** retryable = transient (network, 5xx, rate limit); false = fail the job immediately */
  constructor(message: string, public retryable = false) {
    super(message)
  }
}

export async function fetchJson(url: string, init: RequestInit & { timeoutMs?: number } = {}) {
  const { timeoutMs = 15000, ...rest } = init
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...rest, signal: ctl.signal })
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    return { res, body }
  } catch (e) {
    throw new PublishError(e instanceof Error && e.name === 'AbortError' ? 'Request timed out' : 'Network error', true)
  } finally {
    clearTimeout(timer)
  }
}
