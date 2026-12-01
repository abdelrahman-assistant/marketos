import { describe, expect, it } from 'vitest'
import crypto from 'crypto'
import { verifyPolarWebhook } from '../src/lib/payments/polar'

// Polar issues Standard Webhooks secrets: "whsec_" + base64 key material.
const KEY_BYTES = crypto.randomBytes(32)
const SECRET = `whsec_${KEY_BYTES.toString('base64')}`
const BODY = JSON.stringify({ type: 'order.paid', data: { id: 'order_1' } })
const MSG_ID = 'msg_2abc'
const TS = String(Math.floor(Date.now() / 1000))

function sign(body: string, key: Buffer, id = MSG_ID, ts = TS): string {
  const sig = crypto.createHmac('sha256', key).update(`${id}.${ts}.${body}`, 'utf8').digest('base64')
  return `v1,${sig}`
}

function headers(signature: string, id = MSG_ID, ts = TS): Record<string, string> {
  return { 'webhook-id': id, 'webhook-timestamp': ts, 'webhook-signature': signature }
}

describe('verifyPolarWebhook', () => {
  it('accepts a valid Standard Webhooks signature', () => {
    expect(verifyPolarWebhook(BODY, headers(sign(BODY, KEY_BYTES)), SECRET)).toBe(true)
  })

  it('accepts a signature when the literal secret is the key', () => {
    const literal = Buffer.from(SECRET, 'utf8')
    expect(verifyPolarWebhook(BODY, headers(sign(BODY, literal)), SECRET)).toBe(true)
  })

  it('rejects a tampered body', () => {
    expect(verifyPolarWebhook(BODY + ' ', headers(sign(BODY, KEY_BYTES)), SECRET)).toBe(false)
  })

  it('rejects the wrong secret', () => {
    const other = crypto.randomBytes(32)
    expect(verifyPolarWebhook(BODY, headers(sign(BODY, other)), SECRET)).toBe(false)
  })

  it('rejects an old timestamp', () => {
    const old = String(Math.floor(Date.now() / 1000) - 3600)
    expect(verifyPolarWebhook(BODY, headers(sign(BODY, KEY_BYTES, MSG_ID, old), MSG_ID, old), SECRET)).toBe(false)
  })

  it('rejects missing headers', () => {
    expect(verifyPolarWebhook(BODY, {}, SECRET)).toBe(false)
    expect(verifyPolarWebhook(BODY, { 'webhook-id': MSG_ID }, SECRET)).toBe(false)
  })
})
