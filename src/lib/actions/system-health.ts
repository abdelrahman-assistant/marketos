'use server'

import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'
import { requirePlatformAdmin } from './admin-workspaces'

export interface ServiceCheck {
  name: string
  status: 'healthy' | 'degraded' | 'down' | 'unknown'
  detail: string
  latency?: number
}

async function withLatency<T>(fn: () => Promise<T>): Promise<{ result: T; latency: number }> {
  const start = Date.now()
  const result = await fn()
  return { result, latency: Date.now() - start }
}

export async function getSystemHealth(): Promise<ServiceCheck[]> {
  const results: ServiceCheck[] = []

  await requirePlatformAdmin()

  const cookiestore = await cookies()
  const supabase = createClient(cookiestore)

  // 1. Supabase Database
  try {
    const { result, latency } = await withLatency(async () => {
      const { data, error } = await supabase.from('plans').select('id').limit(1)
      if (error) throw new Error(error.message)
      return data
    })
    results.push({ name: 'Supabase Database', status: 'healthy', detail: `Connected (${latency}ms)`, latency })
  } catch (e) {
    results.push({ name: 'Supabase Database', status: 'down', detail: `Cannot reach database: ${e instanceof Error ? e.message : 'Unknown error'}` })
  }

  // 2. Supabase Auth
  try {
    const { result, latency } = await withLatency(async () => {
      const { data, error } = await supabase.auth.getUser()
      if (error) throw new Error(error.message)
      return data
    })
    if (result?.user) {
      results.push({ name: 'Supabase Auth', status: 'healthy', detail: `Operational (${latency}ms)`, latency })
    } else {
      results.push({ name: 'Supabase Auth', status: 'degraded', detail: `Responding but no user context (${latency}ms)`, latency })
    }
  } catch (e) {
    results.push({ name: 'Supabase Auth', status: 'down', detail: `Auth endpoint unreachable: ${e instanceof Error ? e.message : 'Unknown error'}` })
  }

  // 3. Cloudinary CDN
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  if (cloudName) {
    try {
      const { latency } = await withLatency(async () => {
        const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/ping`, {
          method: 'GET',
          signal: AbortSignal.timeout(5000),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
      })
      results.push({ name: 'Cloudinary CDN', status: 'healthy', detail: `API reachable (${latency}ms)`, latency })
    } catch (e) {
      results.push({ name: 'Cloudinary CDN', status: 'degraded', detail: `API unreachable: ${e instanceof Error ? e.message : 'Unknown error'}` })
    }
  } else {
    results.push({ name: 'Cloudinary CDN', status: 'unknown', detail: 'CLOUD_NAME not configured' })
  }

  // 4. Meta Graph API
  const metaAppId = process.env.META_APP_ID
  const metaAppSecret = process.env.META_APP_SECRET
  if (metaAppId && metaAppSecret) {
    try {
      const { latency } = await withLatency(async () => {
        const res = await fetch(
          `https://graph.facebook.com/v19.0/oauth/access_token?client_id=${metaAppId}&client_secret=${metaAppSecret}&grant_type=client_credentials`,
          { signal: AbortSignal.timeout(5000) },
        )
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
      })
      results.push({ name: 'Meta Graph API', status: 'healthy', detail: `Token endpoint reachable (${latency}ms)`, latency })
    } catch (e) {
      results.push({ name: 'Meta Graph API', status: 'degraded', detail: `API unreachable: ${e instanceof Error ? e.message : 'Unknown error'}` })
    }
  } else {
    const missing = [metaAppId ? null : 'APP_ID', metaAppSecret ? null : 'APP_SECRET'].filter(Boolean)
    results.push({ name: 'Meta Graph API', status: 'unknown', detail: `Not configured (${missing.join(', ')})` })
  }

  // 5. Paymob Gateway
  try {
    const { data: dbSettings } = await supabase
      .from('system_settings')
      .select('key, value')
      .in('key', ['paymob.api_key', 'paymob.hmac_secret', 'paymob.integration_id', 'paymob.iframe_id'])

    const dbMap = new Map((dbSettings || []).map((s: { key: string; value: unknown }) => [s.key, s.value as string]))
    const apiKey = dbMap.get('paymob.api_key') || process.env.PAYMOB_API_KEY || ''

    if (apiKey) {
      try {
        const { latency } = await withLatency(async () => {
          const res = await fetch('https://accept.paymob.com/api/auth/tokens', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ api_key: apiKey }),
            signal: AbortSignal.timeout(5000),
          })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
        })
        results.push({ name: 'Paymob Gateway', status: 'healthy', detail: `Auth endpoint reachable (${latency}ms)`, latency })
      } catch (e) {
        results.push({ name: 'Paymob Gateway', status: 'degraded', detail: `API unreachable: ${e instanceof Error ? e.message : 'Unknown error'}` })
      }
    } else {
      results.push({ name: 'Paymob Gateway', status: 'unknown', detail: 'Not configured' })
    }
  } catch {
    results.push({ name: 'Paymob Gateway', status: 'unknown', detail: 'Cannot read configuration' })
  }

  // 6. Email Service (Resend)
  const resendKey = process.env.RESEND_API_KEY
  if (resendKey) {
    try {
      const { latency } = await withLatency(async () => {
        const res = await fetch('https://api.resend.com/emails', {
          headers: {
            'Authorization': `Bearer ${resendKey}`,
          },
          signal: AbortSignal.timeout(5000),
        })
        if (res.status === 200 || res.status === 422) {
          // 422 means invalid request but API is reachable
          return
        }
        throw new Error(`HTTP ${res.status}`)
      })
      results.push({ name: 'Email Service', status: 'healthy', detail: `API reachable (${latency}ms)`, latency })
    } catch (e) {
      results.push({ name: 'Email Service', status: 'degraded', detail: `API unreachable: ${e instanceof Error ? e.message : 'Unknown error'}` })
    }
  } else {
    results.push({ name: 'Email Service', status: 'unknown', detail: 'RESEND_API_KEY not configured' })
  }

  return results
}
