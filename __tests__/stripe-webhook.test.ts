import { describe, expect, it } from 'vitest'
import crypto from 'crypto'
import { verifyStripeWebhook } from '../src/lib/payments/stripe'

const SECRET = 'whsec_test_secret'
const BODY = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' })

function sign(body: string, secret: string, ts: number): string {
  const sig = crypto.createHmac('sha256', secret).update(`${ts}.${body}`, 'utf8').digest('hex')
  return `t=${ts},v1=${sig}`
}

describe('verifyStripeWebhook', () => {
  it('accepts a valid signature', () => {
    const ts = Math.floor(Date.now() / 1000)
    expect(verifyStripeWebhook(BODY, sign(BODY, SECRET, ts), SECRET)).toBe(true)
  })

  it('rejects a tampered body', () => {
    const ts = Math.floor(Date.now() / 1000)
    const header = sign(BODY, SECRET, ts)
    expect(verifyStripeWebhook(BODY + ' ', header, SECRET)).toBe(false)
  })

  it('rejects the wrong secret', () => {
    const ts = Math.floor(Date.now() / 1000)
    expect(verifyStripeWebhook(BODY, sign(BODY, 'whsec_other', ts), SECRET)).toBe(false)
  })

  it('rejects an old timestamp', () => {
    const ts = Math.floor(Date.now() / 1000) - 3600
    expect(verifyStripeWebhook(BODY, sign(BODY, SECRET, ts), SECRET)).toBe(false)
  })

  it('rejects a malformed header', () => {
    expect(verifyStripeWebhook(BODY, 'garbage', SECRET)).toBe(false)
    expect(verifyStripeWebhook(BODY, '', SECRET)).toBe(false)
  })
})
