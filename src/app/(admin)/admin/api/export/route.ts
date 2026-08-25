import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import { isAdminUser } from '@/lib/actions/admin'

function escapeCsv(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export async function GET(request: Request) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search') || undefined
  const plan = searchParams.get('plan') || undefined

  const admin = createAdminClient()
  // Export scans a bounded batch (Auth admin caps perPage at 1000) — documented limit.
  const { data: usersRes } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  const allUsers = (usersRes?.users || []) as {
    id: string
    email: string
    user_metadata?: { display_name?: string }
    created_at?: string
    last_sign_in_at?: string
  }[]

  let filtered = allUsers
  if (search) {
    const needle = search.toLowerCase()
    filtered = filtered.filter((u) => {
      const display = typeof u.user_metadata?.display_name === 'string' ? u.user_metadata.display_name : ''
      return (
        (u.email || '').toLowerCase().includes(needle) ||
        display.toLowerCase().includes(needle)
      )
    })
  }

  const plans = await getCurrentPlansByUser(admin)
  const workspacesByUser = await getWorkspaceCounts(admin)

  const header = ['Name', 'Email', 'Plan', 'Workspaces', 'Created', 'Last Login', 'Status']
  const rows = filtered.map((u) => {
    const displayName = typeof u.user_metadata?.display_name === 'string' ? u.user_metadata.display_name : ''
    const planName = plans.get(u.id) || 'free'
    const status = planName && planName !== 'free' ? 'active' : 'inactive'
    return [
      displayName,
      u.email,
      planName,
      workspacesByUser.get(u.id) ?? 0,
      u.created_at || '',
      u.last_sign_in_at || '',
      status,
    ]
  })

  // Honour an explicit plan filter (computed from current plan).
  const finalRows = plan ? rows.filter((r) => r[2] === plan) : rows

  const csv = [header, ...finalRows].map((r) => r.map(escapeCsv).join(',')).join('\n')
  const body = '﻿' + csv

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="admin-users-export.csv"',
    },
  })
}

async function getCurrentPlansByUser(
  admin: ReturnType<typeof createAdminClient>
): Promise<Map<string, string>> {
  const { data } = await admin.from('subscriptions').select('user_id, plan_name, status')
  const map = new Map<string, string>()
  for (const sub of (data as { user_id: string; plan_name: string; status: string }[]) || []) {
    if (sub.status === 'active' || sub.status === 'trialing') {
      map.set(sub.user_id, sub.plan_name)
    }
  }
  return map
}

async function getWorkspaceCounts(
  admin: ReturnType<typeof createAdminClient>
): Promise<Map<string, number>> {
  const { data } = await admin
    .from('workspaces')
    .select('owner_id')
    .is('deleted_at', null)
  const map = new Map<string, number>()
  for (const w of (data as { owner_id: string }[]) || []) {
    map.set(w.owner_id, (map.get(w.owner_id) || 0) + 1)
  }
  return map
}
