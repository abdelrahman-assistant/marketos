import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import type { Content } from '@/types'

export async function POST(request: Request) {
  const { slug, start, end } = await request.json()

  if (!slug || !start || !end) {
    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
  }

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

  const { data } = await supabase
    .from('content')
    .select('*')
    .eq('workspace_id', link.workspace_id)
    .is('deleted_at', null)
    .gte('scheduled_at', start)
    .lt('scheduled_at', end)
    .order('scheduled_at', { ascending: true })

  return NextResponse.json(data as Content[])
}
