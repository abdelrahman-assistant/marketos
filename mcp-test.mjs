// End-to-end MCP smoke test against the deployed MarketOS MCP endpoint.
// Usage: MCP_TOKEN=mos_... node /tmp/mcp-test.mjs
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const token = process.env.MCP_TOKEN
if (!token) {
  console.error('MCP_TOKEN missing')
  process.exit(1)
}

const transport = new StreamableHTTPClientTransport(new URL('https://marktos.online/mcp'), {
  requestInit: { headers: { Authorization: `Bearer ${token}` } },
})
const client = new Client({ name: 'marketos-smoke', version: '1.0.0' }, { capabilities: {} })

const text = (r) => (r?.content ?? []).map((c) => c.text ?? '').join('\n')

try {
  await client.connect(transport)
  const info = client.getServerVersion()
  console.log('CONNECTED', JSON.stringify(info))

  const tools = await client.listTools()
  console.log('TOOLS', tools.tools.length, tools.tools.map((t) => t.name).join(','))

  const workspaces = await client.callTool({ name: 'list_workspaces', arguments: {} })
  console.log('WORKSPACES', text(workspaces).slice(0, 400))

  const overview = await client.callTool({ name: 'agency_overview', arguments: {} })
  console.log('OVERVIEW', text(overview).slice(0, 300))

  const wsId = process.env.MCP_WS
  if (wsId) {
    const content = await client.callTool({ name: 'create_content', arguments: { workspace_id: wsId, title: 'MCP smoke draft', caption: 'created by the MCP smoke test', platform: 'instagram' } })
    console.log('CREATE_CONTENT', text(content).slice(0, 300))
    const created = JSON.parse(text(content))
    const contentId = created?.id ?? created?.content?.id

    if (contentId) {
      const sched = await client.callTool({
        name: 'schedule_content',
        arguments: { content_id: contentId, scheduled_for: new Date(Date.now() + 3 * 864e5).toISOString() },
      })
      console.log('SCHEDULE', text(sched).slice(0, 500))

      const got = await client.callTool({ name: 'get_content', arguments: { content_id: contentId } })
      const row = JSON.parse(text(got))
      console.log('AFTER_SCHEDULE_STATUS', row?.status, row?.scheduledAt ?? row?.scheduled_at ?? '')
    }

    const pub = await client.callTool({ name: 'publishing_status', arguments: { workspace_id: wsId } })
    console.log('PUBLISHING', text(pub).slice(0, 400))

    const task = await client.callTool({ name: 'create_task', arguments: { workspace_id: wsId, title: 'MCP smoke task', due_date: new Date(Date.now() + 2 * 864e5).toISOString() } })
    console.log('CREATE_TASK', text(task).slice(0, 200))
  }

  await client.close()
  console.log('DONE')
} catch (err) {
  console.error('FAILED', err?.message || err)
  process.exit(2)
}
