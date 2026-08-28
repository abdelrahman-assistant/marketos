import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isAdminUser } from '@/lib/actions/admin'
import { getCurrentUser } from '@/lib/auth'

function escapeCsv(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export async function GET(request: Request) {
  const user = await getCurrentUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search') || undefined
  const plan = searchParams.get('plan') || undefined

  const allUsers = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, displayName: true, createdAt: true, lastLoginAt: true, metadata: true },
  })

  let filtered = allUsers
  if (search) {
    const needle = search.toLowerCase()
    filtered = filtered.filter((u) => {
      const display = u.displayName || ''
      return (u.email || '').toLowerCase().includes(needle) || display.toLowerCase().includes(needle)
    })
  }

  const subs = await prisma.subscription.findMany({
    where: { status: 'active', deletedAt: null },
    include: { plan: { select: { name: true } } },
  })
  const plans = new Map<string, string>()
  for (const sub of subs) {
    if (!sub.userId) continue
    plans.set(sub.userId, sub.plan?.name || 'free')
  }

  const workspaces = await prisma.workspace.findMany({
    where: { deletedAt: null },
    select: { ownerId: true },
  })
  const workspacesByUser = new Map<string, number>()
  for (const w of workspaces) {
    if (!w.ownerId) continue
    workspacesByUser.set(w.ownerId, (workspacesByUser.get(w.ownerId) || 0) + 1)
  }

  const header = ['Name', 'Email', 'Plan', 'Workspaces', 'Created', 'Last Login', 'Status']
  const rows = filtered.map((u) => {
    const displayName = u.displayName || ''
    const planName = plans.get(u.id) || 'free'
    const status = planName && planName !== 'free' ? 'active' : 'inactive'
    return [
      displayName,
      u.email,
      planName,
      workspacesByUser.get(u.id) ?? 0,
      u.createdAt.toISOString(),
      u.lastLoginAt ? u.lastLoginAt.toISOString() : '',
      status,
    ]
  })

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
