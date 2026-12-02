import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { z } from 'zod'
import { rpcAs } from '@/lib/api-client'
import { FILE_SIZE_LIMITS, getFileType, matchesMagic, saveFileLocally } from '@/lib/upload'

/**
 * MarketOS MCP endpoint (Model Context Protocol, Streamable HTTP, stateless).
 *
 * Auth: `Authorization: Bearer mos_...` - an OAuth access token or personal
 * access token minted by this app. Every tool call is forwarded to the API
 * with that token, so the existing workspace membership and role checks apply
 * exactly as they do in the web app: a token only ever sees its own user's
 * workspaces.
 */

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, DELETE, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type, mcp-session-id, mcp-protocol-version',
  'access-control-expose-headers': 'mcp-session-id',
}

function unauthorized() {
  return new Response(
    JSON.stringify({ jsonrpc: '2.0', error: { code: -32001, message: 'Unauthorized' }, id: null }),
    {
      status: 401,
      headers: {
        ...CORS,
        'content-type': 'application/json',
        'www-authenticate': 'Bearer resource_metadata="https://marktos.online/.well-known/oauth-protected-resource"',
      },
    },
  )
}

type ToolResult = { content: { type: 'text'; text: string }[]; isError?: boolean }

function ok(data: unknown): ToolResult {
  return { content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }] }
}

function fail(message: string): ToolResult {
  return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true }
}

function buildServer(token: string) {
  const call = <T,>(module: string, fn: string, ...args: unknown[]) => rpcAs<T>(token, module, fn, ...args)

  const server = new McpServer(
    { name: 'marketos', version: '1.0.0' },
    {
      instructions:
        'MarketOS is a marketing content workspace for agencies and their clients. Use list_workspaces first to discover workspace ids, then read content, tasks and calendar for that workspace. To post a picture, call upload_media with the image bytes in base64 and pass the returned url in create_content or update_content media_urls. To publish to a connected channel (now or at a time) use list_channels then publish_to_channel: it previews first and posts only with confirm=true, so always show the user the preview and wait for their yes. Scheduling sets a post to "scheduled" at a date/time and, when the workspace has a publishing provider connected, also queues the actual publish job.',
    },
  )

  const tool = (
    name: string,
    description: string,
    shape: Record<string, z.ZodTypeAny>,
    run: (args: Record<string, unknown>) => Promise<ToolResult>,
  ) => {
    server.registerTool(name, { description, inputSchema: shape }, async (args: Record<string, unknown>) => {
      const workspaceId = typeof args?.workspace_id === 'string' ? args.workspace_id : null
      try {
        const result = await run(args ?? {})
        void call('mcp', 'recordToolCall', {
          tool: name,
          workspaceId,
          ok: !result.isError,
          detail: result.isError ? result.content[0]?.text?.slice(0, 300) : null,
        }).catch(() => {})
        return result
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Tool failed'
        void call('mcp', 'recordToolCall', {
          tool: name,
          workspaceId,
          ok: false,
          detail: message.slice(0, 300),
        }).catch(() => {})
        return fail(message)
      }
    })
  }

  // ---------------- read ----------------

  tool('list_workspaces', 'List the workspaces (clients) this account can open, with counts.', {}, async () =>
    ok(await call('workspace', 'getWorkspaces')),
  )

  tool(
    'agency_overview',
    'Agency-wide numbers: clients, open and overdue tasks, content awaiting review, scheduled and published this week, plus what needs attention and what is coming up.',
    {},
    async () => ok(await call('workspace', 'getAgencyOverview')),
  )

  tool(
    'agency_tasks',
    'All open tasks across every client workspace, with the client name, due date and overdue flag.',
    {},
    async () => ok(await call('workspace', 'getAgencyTasks')),
  )

  tool(
    'workspace_dashboard',
    'Dashboard numbers for one workspace: open/overdue/completed tasks, members, content by status, upcoming items.',
    { workspace_id: z.string().describe('Workspace id from list_workspaces') },
    async (a) => ok(await call('dashboard', 'getWorkspaceDashboardData', a.workspace_id)),
  )

  tool('list_content', 'All content items in a workspace (title, platform, status, scheduled date, assignee).', { workspace_id: z.string() }, async (a) =>
    ok(await call('content', 'getContents', a.workspace_id)),
  )

  tool('get_content', 'One content item with its caption, platforms, status and review notes.', { content_id: z.string() }, async (a) =>
    ok(await call('content', 'getContent', a.content_id)),
  )

  tool('review_queue', 'Content in one workspace that is waiting for review.', { workspace_id: z.string() }, async (a) =>
    ok(await call('content-workflow', 'getReviewQueue', a.workspace_id)),
  )

  tool('list_tasks', 'Tasks in one workspace.', { workspace_id: z.string() }, async (a) =>
    ok(await call('tasks', 'listTasks', a.workspace_id)),
  )

  tool(
    'calendar_events',
    'Calendar items (content, tasks, planned posts, meetings) for a workspace between two ISO dates.',
    {
      workspace_id: z.string(),
      start: z.string().describe('ISO date/time, start of range'),
      end: z.string().describe('ISO date/time, end of range'),
    },
    async (a) => ok(await call('calendar', 'getCalendarEvents', a.workspace_id, { start: a.start, end: a.end })),
  )

  tool('list_strategies', 'Brand strategies (voice, pillars, audience) saved for a workspace.', { workspace_id: z.string() }, async (a) =>
    ok(await call('strategy', 'listStrategies', a.workspace_id)),
  )

  tool(
    'planning_items',
    'Content plan entries for a workspace between two ISO dates.',
    { workspace_id: z.string(), start: z.string(), end: z.string() },
    async (a) => ok(await call('planning', 'listPlanningItemsInRange', a.workspace_id, a.start, a.end)),
  )

  tool(
    'publishing_status',
    'Whether a workspace can actually auto-publish: the active provider (e.g. Postiz) and recent publish jobs.',
    { workspace_id: z.string() },
    async (a) => {
      const state = await call<{
        activeProvider: string | null
        providers: { id: string; connected: boolean; isActive: boolean }[]
        jobs: { id: string; status: string; scheduledFor: string }[]
      }>('publishing', 'getPublishingState', a.workspace_id)
      return ok({
        active_provider: state.activeProvider,
        can_auto_publish: !!state.activeProvider,
        connected_providers: state.providers.filter((p) => p.connected).map((p) => p.id),
        recent_jobs: state.jobs.slice(0, 5),
        note: state.activeProvider
          ? 'Scheduling queues a real publish job.'
          : 'No publishing provider connected: scheduling still sets the content to scheduled in MarketOS, but nothing is posted automatically until a provider is connected in workspace settings.',
      })
    },
  )

  // ---------------- media ----------------

  tool(
    'upload_media',
    'Upload one image (or PDF/video) into MarketOS from base64 bytes and get a URL to attach to a content item. Use this whenever a post needs a picture: call it first, then pass the returned url in create_content or update_content media_urls. Images are converted to WebP and resized to 2048px, GIFs keep their animation.',
    {
      filename: z.string().describe('File name with its extension, e.g. post.png'),
      mime_type: z.string().describe('image/jpeg, image/png, image/webp, image/gif, video/mp4, application/pdf ...'),
      data_base64: z.string().describe('The file bytes as base64; a data:image/...;base64, prefix is accepted'),
      purpose: z.string().optional().describe('content (default), avatar, document'),
    },
    async (a) => {
      const raw = String(a.data_base64 ?? '').replace(/^data:[^;]*;base64,/, '').replace(/\s+/g, '')
      if (!raw) return fail('data_base64 is required')
      const buffer = Buffer.from(raw, 'base64')
      if (!buffer.length) return fail('data_base64 did not decode to any bytes')
      const mimeType = String(a.mime_type ?? '')
      const fileType = getFileType(mimeType)
      if (!fileType) return fail(`Unsupported mime_type ${mimeType || '(empty)'}`)
      const limit = fileType === 'image' ? FILE_SIZE_LIMITS.image : fileType === 'video' ? FILE_SIZE_LIMITS.video : FILE_SIZE_LIMITS.document
      if (buffer.length > limit) return fail(`File is ${Math.round(buffer.length / 1024 / 1024)}MB; the limit for ${fileType} is ${Math.round(limit / 1024 / 1024)}MB`)
      if (!matchesMagic(buffer, mimeType)) return fail('The bytes do not match mime_type')

      let bytes = buffer
      let name = String(a.filename || 'upload').replace(/[^\w.-]+/g, '-')
      let mime = mimeType
      if (fileType === 'image' && mimeType !== 'image/gif') {
        try {
          const sharp = (await import('sharp')).default
          bytes = await sharp(buffer, { limitInputPixels: 80_000_000 })
            .rotate()
            .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer()
          mime = 'image/webp'
          name = `${name.replace(/\.[^.]+$/, '') || 'image'}.webp`
        } catch {
          return fail('The image is corrupt or in an unsupported format')
        }
      }

      const saved = await saveFileLocally(bytes, name, mime, '')
      const row = await call<{ id: string; url: string }>('mediaFile', 'registerUploaded', {
        storedName: saved.storedName,
        filename: name,
        mimeType: mime,
        size: bytes.length,
        purpose: a.purpose ?? 'content',
      })
      return ok({
        media_file_id: row.id,
        url: row.url,
        filename: name,
        mime_type: mime,
        size: bytes.length,
        next: 'Pass this url in create_content or update_content media_urls, then schedule_content.',
      })
    },
  )

  // ---------------- write ----------------

  tool(
    'create_content',
    'Create a draft content item in a workspace.',
    {
      workspace_id: z.string(),
      title: z.string(),
      caption: z.string().optional(),
      platform: z.string().optional().describe('instagram, facebook, tiktok, linkedin, x, youtube ...'),
      status: z.enum(['draft', 'in_review']).optional(),
      media_urls: z
        .array(z.string())
        .optional()
        .describe('Image URLs from upload_media, in the order they should appear on the post'),
    },
    async (a) =>
      ok(
        await call('content', 'createContent', a.workspace_id, {
          title: a.title,
          caption: a.caption ?? '',
          platform: a.platform ?? 'instagram',
          status: a.status ?? 'draft',
          media_urls: a.media_urls ?? [],
        }),
      ),
  )

  tool(
    'update_content',
    'Edit the title or caption of a content item. Status changes are allowed only for managers and admins.',
    {
      content_id: z.string(),
      title: z.string().optional(),
      caption: z.string().optional(),
      status: z.enum(['draft', 'in_review', 'changes_requested', 'approved', 'ready', 'scheduled']).optional(),
      media_urls: z
        .array(z.string())
        .optional()
        .describe('Replace the post attachments with these URLs from upload_media (send [] to remove them)'),
    },
    async (a) => {
      const updates: Record<string, unknown> = {}
      if (a.title !== undefined) updates.title = a.title
      if (a.caption !== undefined) updates.caption = a.caption
      if (a.media_urls !== undefined) updates.media_urls = a.media_urls
      if (a.status !== undefined) updates.status = a.status
      if (!Object.keys(updates).length) return fail('Nothing to update')
      await call('content', 'updateContent', a.content_id, updates)
      return ok(await call('content', 'getContent', a.content_id))
    },
  )

  tool(
    'create_task',
    'Create a task in a workspace.',
    {
      workspace_id: z.string(),
      title: z.string(),
      description: z.string().optional(),
      due_date: z.string().optional().describe('ISO date'),
      status: z.enum(['todo', 'in_progress', 'done']).optional(),
    },
    async (a) =>
      ok(
        await call('tasks', 'createTask', a.workspace_id, {
          title: a.title,
          description: a.description ?? '',
          due_date: a.due_date ?? null,
          status: a.status ?? 'todo',
        }),
      ),
  )

  tool('submit_content_for_review', 'Move a content item into review (what an employee does when a draft is ready).', { content_id: z.string() }, async (a) =>
    ok(await call('content-workflow', 'submitContentForReview', a.content_id)),
  )

  tool(
    'schedule_content',
    'Schedule a content item at a date and time: sets it to scheduled (and updates its calendar entry). If the workspace has a publishing provider connected, it also queues the real publish job; otherwise it stays scheduled inside MarketOS.',
    {
      content_id: z.string(),
      scheduled_for: z.string().describe('ISO date/time, when the post should go out'),
      publish: z.boolean().optional().describe('Queue the actual publish job when a provider is connected (default true)'),
    },
    async (a) => {
      const when = new Date(String(a.scheduled_for))
      if (Number.isNaN(when.getTime())) return fail('scheduled_for must be an ISO date/time')
      if (when.getTime() < Date.now() - 60_000) return fail('scheduled_for is in the past')

      const content = await call<{
        id: string
        workspace_id?: string
        workspaceId?: string
        title: string
        caption: string
        status: string
      }>('content', 'getContent', a.content_id)
      const workspaceId = content.workspace_id ?? content.workspaceId
      if (!workspaceId) return fail('Content not found')
      await call('content', 'updateContent', a.content_id, {
        status: 'scheduled',
        scheduled_at: when.toISOString(),
      })

      let publishJobId: string | null = null
      let delivery = 'in_app_only'
      let note =
        'Content is scheduled in MarketOS. No publishing provider is connected for this workspace, so nothing is posted automatically.'

      if (a.publish !== false) {
        try {
          const job = await call<{ id: string }>('publishing', 'schedulePost', workspaceId, {
            text: content.caption || content.title,
            scheduledFor: when.toISOString(),
            contentId: content.id,
          })
          publishJobId = job.id
          delivery = 'publish_job_queued'
          note = 'Content is scheduled and a publish job is queued with the connected provider.'
        } catch (err) {
          const message = err instanceof Error ? err.message : 'publish not available'
          note = `Content is scheduled in MarketOS, but no publish job was queued: ${message}`
        }
      }

      return ok({
        content_id: content.id,
        workspace_id: workspaceId,
        status: 'scheduled',
        scheduled_for: when.toISOString(),
        delivery,
        publish_job_id: publishJobId,
        note,
      })
    },
  )

  tool(
    'list_channels',
    'Connected social channels of a workspace (id, network, handle, status, whether publishing is blocked) and the 20 latest publish jobs. Use the channel id with publish_to_channel.',
    { workspace_id: z.string() },
    async (a) => {
      const st = await call<{ accounts: unknown[]; jobs: unknown[] }>('social', 'getSocialState', a.workspace_id)
      return ok({ channels: st.accounts, recent_jobs: st.jobs })
    },
  )

  tool(
    'publish_to_channel',
    'Publish a content item (or free text) to one connected channel, now or at a date/time. SAFE BY DEFAULT: without confirm=true it only returns a preview of exactly what would be published and where, and nothing is posted. Show the preview to the user, then call again with confirm=true once they agree.',
    {
      workspace_id: z.string(),
      channel_id: z.string().describe('Channel id from list_channels'),
      content_id: z.string().optional().describe('Content item to publish; its caption (or title) and media are used'),
      text: z.string().optional().describe('Post text when no content_id is given'),
      scheduled_for: z.string().optional().describe('ISO date/time with timezone. Omit to publish right away.'),
      confirm: z.boolean().optional().describe('Must be true to actually queue the post'),
    },
    async (a) => {
      const workspaceId = String(a.workspace_id)
      let text = typeof a.text === 'string' ? a.text : ''
      let mediaUrls: string[] = []
      let contentTitle: string | null = null
      if (a.content_id) {
        const c = await call<{ id: string; title: string; caption: string; media_urls?: string[]; mediaUrls?: string[] }>('content', 'getContent', a.content_id)
        text = text || c.caption || c.title
        mediaUrls = (c.media_urls ?? c.mediaUrls ?? []).filter((u) => typeof u === 'string' && u.startsWith('/uploads/'))
        contentTitle = c.title
      }
      if (!text.trim()) return fail('Nothing to publish: give content_id or text')
      let when = new Date()
      if (a.scheduled_for) {
        when = new Date(String(a.scheduled_for))
        if (Number.isNaN(when.getTime())) return fail('scheduled_for must be an ISO date/time')
        if (when.getTime() < Date.now() - 60_000) return fail('scheduled_for is in the past')
      }
      const st = await call<{ accounts: { id: string; network: string; handle: string | null; status: string; publishBlock: string | null }[] }>('social', 'getSocialState', workspaceId)
      const ch = st.accounts.find((x) => x.id === a.channel_id)
      if (!ch) return fail('Channel not found in this workspace. Call list_channels.')
      if (ch.status !== 'active') return fail(`Channel is not active (status: ${ch.status}).`)
      if (ch.publishBlock) return fail(`Publishing is blocked on this channel: ${ch.publishBlock}`)
      const preview = {
        channel: { id: ch.id, network: ch.network, handle: ch.handle },
        content_title: contentTitle,
        text,
        media_count: mediaUrls.length,
        when: a.scheduled_for ? when.toISOString() : 'now',
      }
      if (a.confirm !== true) {
        return ok({ posted: false, preview, next: 'Nothing was posted. Ask the user to confirm, then call again with confirm=true.' })
      }
      const job = await call<{ id: string }>('social', 'scheduleSocialPost', workspaceId, {
        accountId: ch.id,
        text,
        scheduledFor: when.toISOString(),
        mediaUrls,
        contentId: a.content_id,
      })
      return ok({ posted: true, job_id: job.id, preview })
    },
  )

  tool(
    'cancel_publish_job',
    'Cancel a queued or failed publish job (from list_channels recent_jobs). Already published posts cannot be recalled.',
    { workspace_id: z.string(), job_id: z.string() },
    async (a) => {
      await call('social', 'cancelSocialJob', a.workspace_id, a.job_id)
      return ok({ canceled: true, job_id: a.job_id })
    },
  )

  tool(
    'schedule_posts',
    'BULK: schedule many posts in one call (up to 50), each to one connected channel at its own date/time. SAFE BY DEFAULT: without confirm=true nothing is queued, you get a per-post check (ok or the exact problem) so you can fix rows and re-send. With confirm=true every valid post is queued, invalid ones are skipped and reported. Results come back per post in the same order, with a summary. Posts sent through Postiz-backed channels are released gradually (about 80 per hour); they stay queued and nothing is lost.',
    {
      workspace_id: z.string(),
      posts: z
        .array(
          z.object({
            channel_id: z.string().describe('Channel id from list_channels'),
            text: z.string(),
            scheduled_for: z.string().describe('ISO date/time with timezone'),
            media_urls: z.array(z.string()).optional().describe('Image paths from upload_media'),
            ref: z.string().optional().describe('Your own label for this row (echoed back in the result)'),
          }),
        )
        .min(1)
        .max(50),
      confirm: z.boolean().optional().describe('Must be true to actually queue the posts'),
    },
    async (a) => {
      const workspaceId = String(a.workspace_id)
      const posts = (a.posts ?? []) as { channel_id: string; text: string; scheduled_for: string; media_urls?: string[]; ref?: string }[]
      const st = await call<{ accounts: { id: string; network: string; handle: string | null; status: string; publishBlock: string | null }[] }>('social', 'getSocialState', workspaceId)
      type Row = { index: number; ref: string | null; channel: string | null; when: string | null; ok: boolean; error?: string; job_id?: string }
      const rows: Row[] = posts.map((p, index) => {
        const ch = st.accounts.find((x) => x.id === p.channel_id)
        const when = new Date(String(p.scheduled_for))
        const base = { index, ref: p.ref ?? null, channel: ch ? `${ch.network}${ch.handle ? ' @' + ch.handle : ''}` : null, when: Number.isNaN(when.getTime()) ? null : when.toISOString() }
        let error: string | undefined
        if (!p.text || !p.text.trim()) error = 'Text is empty'
        else if (!ch) error = 'Channel not found in this workspace (call list_channels)'
        else if (ch.status !== 'active') error = `Channel is not active (status: ${ch.status})`
        else if (ch.publishBlock) error = `Publishing is blocked on this channel: ${ch.publishBlock}`
        else if (Number.isNaN(when.getTime())) error = 'scheduled_for must be an ISO date/time'
        else if (when.getTime() < Date.now() - 60_000) error = 'scheduled_for is in the past'
        return error ? { ...base, ok: false, error } : { ...base, ok: true }
      })
      if (a.confirm !== true) {
        const valid = rows.filter((r) => r.ok).length
        return ok({
          queued: false,
          summary: { total: rows.length, valid, invalid: rows.length - valid },
          posts: rows,
          next: valid === rows.length
            ? 'Nothing was queued. Ask the user to confirm, then call again with the same posts and confirm=true.'
            : 'Nothing was queued. Fix the rows with ok=false (or drop them), show the user, then call again with confirm=true.',
        })
      }
      for (const r of rows) {
        if (!r.ok) continue
        const p = posts[r.index]
        const media = (p.media_urls ?? []).filter((u) => typeof u === 'string' && u.startsWith('/uploads/'))
        try {
          const job = await call<{ id: string }>('social', 'scheduleSocialPost', workspaceId, {
            accountId: p.channel_id,
            text: p.text,
            scheduledFor: new Date(String(p.scheduled_for)).toISOString(),
            mediaUrls: media,
          })
          r.job_id = job.id
        } catch (err) {
          r.ok = false
          r.error = err instanceof Error ? err.message : 'Could not queue this post'
        }
      }
      const queued = rows.filter((r) => r.ok).length
      return ok({
        queued: true,
        summary: { total: rows.length, queued, failed: rows.length - queued },
        posts: rows,
        next: rows.length - queued > 0 ? 'Some posts were not queued, see the error on each row. The queued ones are safe; use cancel_publish_job with a job_id to undo one.' : 'All posts are queued. Use list_channels to watch their status.',
      })
    },
  )

  return server
}

export async function POST(req: Request) {
  const header = req.headers.get('authorization') || ''
  const token = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
  if (!token.startsWith('mos_')) return unauthorized()

  try {
    await rpcAs(token, 'mcp', 'whoami')
  } catch {
    return unauthorized()
  }

  const server = buildServer(token)
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    // upload_media carries files as base64, which inflates by ~4/3, so a 10MB
    // image is a ~14MB request. Give the transport room for the 10MB limit.
    maxRequestBodySize: 20 * 1024 * 1024,
  })
  await server.connect(transport)
  return transport.handleRequest(req)
}

export async function GET() {
  return new Response(JSON.stringify({ error: 'Use POST with an MCP client' }), {
    status: 405,
    headers: { ...CORS, allow: 'POST', 'content-type': 'application/json' },
  })
}

export async function DELETE() {
  return new Response(null, { status: 204, headers: CORS })
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS })
}
