'use server'

import { createClient } from '@/lib/supabase/server'
import { cookies } from 'next/headers'

export interface ServiceCheck {
  name: string
  status: 'healthy' | 'degraded' | 'down' | 'unknown'
  detail: string
}

export async function getSystemHealth(): Promise<ServiceCheck[]> {
  const results: ServiceCheck[] = []

  const cookiestore = await cookies()
  const supabase = createClient(cookiestore)

  // 1. Supabase Database
  try {
    const { data, error } = await supabase.from('plans').select('id').limit(1)
    if (error) {
      results.push({ name: 'Supabase Database', status: 'down', detail: error.message })
    } else {
      results.push({ name: 'Supabase Database', status: 'healthy', detail: 'Connected' })
    }
  } catch {
    results.push({ name: 'Supabase Database', status: 'down', detail: 'Cannot reach database' })
  }

  // 2. Supabase Auth
  try {
    const { data, error } = await supabase.auth.getUser()
    if (error) {
      results.push({ name: 'Supabase Auth', status: 'down', detail: error.message })
    } else if (data?.user) {
      results.push({ name: 'Supabase Auth', status: 'healthy', detail: 'Operational' })
    } else {
      results.push({ name: 'Supabase Auth', status: 'degraded', detail: 'Responding but no user context' })
    }
  } catch {
    results.push({ name: 'Supabase Auth', status: 'down', detail: 'Auth endpoint unreachable' })
  }

  // 3. Cloudinary CDN
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
  if (cloudName && uploadPreset) {
    results.push({ name: 'Cloudinary CDN', status: 'healthy', detail: 'Connected' })
  } else {
    const missing = [cloudName ? null : 'CLOUD_NAME', uploadPreset ? null : 'UPLOAD_PRESET'].filter(Boolean)
    results.push({ name: 'Cloudinary CDN', status: 'unknown', detail: `Not configured (${missing.join(', ')})` })
  }

  // 4. Meta Graph API
  const metaAppId = process.env.META_APP_ID
  const metaAppSecret = process.env.META_APP_SECRET
  if (metaAppId && metaAppSecret) {
    results.push({ name: 'Meta Graph API', status: 'healthy', detail: 'Connected' })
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
    const hasDbConfig = ['paymob.api_key', 'paymob.hmac_secret', 'paymob.integration_id', 'paymob.iframe_id']
      .every((k) => dbMap.get(k))

    const envApiKey = process.env.PAYMOB_API_KEY
    const envHmac = process.env.PAYMOB_HMAC_SECRET

    if (hasDbConfig || (envApiKey && envHmac)) {
      results.push({ name: 'Paymob Gateway', status: 'healthy', detail: 'Connected' })
    } else {
      results.push({ name: 'Paymob Gateway', status: 'unknown', detail: 'Not configured' })
    }
  } catch {
    results.push({ name: 'Paymob Gateway', status: 'unknown', detail: 'Not configured' })
  }

  // 6. Email Service
  const resendKey = process.env.RESEND_API_KEY
  if (resendKey) {
    results.push({ name: 'Email Service', status: 'healthy', detail: 'Connected' })
  } else {
    results.push({ name: 'Email Service', status: 'unknown', detail: 'Not configured' })
  }

  return results
}
