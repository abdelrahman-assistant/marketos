import { prisma } from '@/lib/prisma'
import { sendFcmNotification } from '@/lib/fcm'

export const dynamic = 'force-dynamic'

const REMINDER_TITLE = 'تذكير: موعد نشر قريب ⏰'

interface ContentRow {
  id: string
  title: string | null
  workspaceId: string
  assignedTo: string | null
  workspace: { ownerId: string } | null
}

function ownerIdOf(row: ContentRow): string | null {
  return row.workspace?.ownerId ?? null
}

async function handle(req: Request): Promise<Response> {
  if (req.headers.get('x-cron-secret') !== process.env.CRON_SECRET) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  const now = Date.now()
  const lower = new Date(now + 25 * 60_000)
  const upper = new Date(now + 35 * 60_000)

  const rows = await prisma.content.findMany({
    where: {
      plannedAt: { gte: lower, lte: upper },
      deletedAt: null,
    },
    select: {
      id: true,
      title: true,
      workspaceId: true,
      assignedTo: true,
      workspace: { select: { ownerId: true } },
    },
  })

  let sent = 0
  const failures: string[] = []

  for (const row of rows) {
    // Prefer the assignee; fall back to the workspace owner.
    const userId = row.assignedTo ?? ownerIdOf(row)
    if (!userId) {
      failures.push(`skipped ${row.id}: no recipient`)
      continue
    }

    try {
      await sendFcmNotification({
        userId,
        title: REMINDER_TITLE,
        body: `البوست "${row.title ?? ''}" هينشر خلال 30 دقيقة`,
        data: { link: `/workspace/${row.workspaceId}/content/${row.id}` },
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
