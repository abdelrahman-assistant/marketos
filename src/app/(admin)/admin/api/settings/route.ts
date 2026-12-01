import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getSystemSettings, updateSystemSetting, getAdminAllPlans, upsertPlan } from '@/lib/actions/admin'
import { mustAsync } from '@/lib/action-result'
import { isAdminUser } from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const [settings, plans] = await Promise.all([
      mustAsync(getSystemSettings()),
      mustAsync(getAdminAllPlans()),
    ])
    return NextResponse.json({ settings, plans })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to fetch settings' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = await req.json()

    if (body.type === 'setting') {
      const { key, value } = body
      if (!key) {
        return NextResponse.json({ error: 'Key is required' }, { status: 400 })
      }
      const updated = await mustAsync(updateSystemSetting(key, value, user.id))
      return NextResponse.json({ success: true, setting: updated })
    }

    if (body.type === 'plan') {
      const { id, ...planData } = body
      if (!planData.name || planData.priceEgp === undefined) {
        return NextResponse.json({ error: 'Name and priceEgp are required' }, { status: 400 })
      }
      const plan = await mustAsync(upsertPlan(id || null, planData, user.id))
      return NextResponse.json({ success: true, plan })
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to update settings' }, { status: 500 })
  }
}
