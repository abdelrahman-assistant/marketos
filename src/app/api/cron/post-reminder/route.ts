import { createAdminClient } from '@/lib/supabase/server'
import { createNotification } from '@/lib/actions/notifications'

export const dynamic = 'force-dynamic'

const REMINDER_TITLE = 'تذكير: موعد نشر قريب ⏰'

interface ContentRow {
  id: string
  title: string | null
  workspace_id: string
  assigned_to: string | null
  workspaces: { owner_id: string } | { owner_id: string }[] | null
}

function ownerIdOf(row: ContentRow): string | null {
  const ws = row.workspaces
  if (!ws) return null
  if (Array.isArray(ws)) return ws[0]?.owner_id ?? null
  return ws.owner_id ?? null
}

async function handle(req: Request): Promise<Response> {
  if (req.headers.get('x-cron-secret') !== process.env.CRON_SECRET) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  const supabase = createAdminClient()

  const now = Date.now()
  const lower = new Date(now + 25 * 60_000).toISOString()
  const upper = new Date(now + 35 * 60_000).toISOString()

  const { data, error } = await supabase
    .from('content')
    .select('id, title, workspace_id, assigned_to, workspaces(owner_id)')
    .gte('planned_at', lower)
    .lte('planned_at', upper)
    .eq('reminder_sent', false)
    .is('deleted_at', null)

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 })
  }

  const rows = (data as ContentRow[] | null) || []
  let sent = 0
  const failures: string[] = []

  for (const row of rows) {
    // Prefer the assignee; fall back to the workspace owner.
    const userId = row.assigned_to ?? ownerIdOf(row)
    if (!userId) {
      failures.push(`skipped ${row.id}: no recipient`)
      continue
    }

    try {
      // Mark sent FIRST to avoid double-sending if the cron overlaps.
      const { error: updErr } = await supabase
        .from('content')
        .update({ reminder_sent: true })
        .eq('id', row.id)
        .eq('reminder_sent', false)

      if (updErr) throw updErr

      // createNotification() logs internally on failure and returns void, so a
      // successful update + no throw here is treated as delivered.
      await createNotification({
        workspaceId: row.workspace_id,
        userId,
        type: 'info',
        title: REMINDER_TITLE,
        body: `البوست "${row.title ?? ''}" هينشر خلال 30 دقيقة`,
        link: `/workspace/${row.workspace_id}/content/${row.id}`,
      })

      sent++
    } catch (e) {
      failures.push(`failed ${row.id}: ${(e as Error).message}`)
    }
  }

  console.log(
    `[post-reminder] processed: ${sent} notifications sent, ` +
      `scanned: ${rows.length}, failures: ${failures.length}` +
      (failures.length ? ` -- ${failures.join('; ')}` : '')
  )

  return Response.json({ ok: true, scanned: rows.length, sent, failures })
}

export async function GET(req: Request) {
  return handle(req)
}

export async function POST(req: Request) {
  return handle(req)
}
