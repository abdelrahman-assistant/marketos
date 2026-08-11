import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/lib/supabase/server'

const PUBLIC_CONTENT_FIELDS = 'id, title, caption, platform, platforms, media_urls, planned_at, scheduled_at, published_at, status, created_at, updated_at'

export async function POST(request: Request) {
  const { slug, start, end } = await request.json()

  if (!slug || !start || !end) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
  }

  // Boundary: resolve + validate the share token with the anon key (RLS-gated).
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )

  const { data: link } = await supabase
    .from('shared_links')
    .select('workspace_id')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!link) {
    return NextResponse.json({ error: 'Invalid or disabled share link' }, { status: 403 })
  }

  // Only then may the server read that workspace's scheduled content. Anon
  // visitors never touch `content` directly (RLS blocks them; admin client is
  // server-side only).
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('content')
    .select(PUBLIC_CONTENT_FIELDS)
    .eq('workspace_id', link.workspace_id)
    .is('deleted_at', null)
    .gte('planned_at', start)
    .lt('planned_at', end)
    .order('planned_at', { ascending: true })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data || [])
}