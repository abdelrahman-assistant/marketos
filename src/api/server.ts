import Fastify from 'fastify'
import { getCtx } from './context'
import { getHandler, registerHandlers } from './rpc'
import { workspaceHandlers } from './handlers/workspace'

registerHandlers('workspace', workspaceHandlers)

const app = Fastify({ logger: process.env.NODE_ENV !== 'production' })

app.get('/healthz', async () => ({ ok: true, service: 'marketos-api' }))

app.post('/rpc/:module/:fn', async (req, reply) => {
  const { module, fn } = req.params as { module: string; fn: string }
  const handler = getHandler(module, fn)
  if (!handler) return reply.code(404).send({ error: `Unknown handler ${module}.${fn}` })

  const ctx = await getCtx(req)
  const args = Array.isArray(req.body) ? req.body : []

  try {
    const result = await handler(ctx, ...args)
    return reply.send({ result: result === undefined ? null : result })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal error'
    if (message === 'Unauthorized') return reply.code(401).send({ error: message })
    if (message === 'Forbidden') return reply.code(403).send({ error: message })
    if (/not found/i.test(message)) return reply.code(404).send({ error: message })
    req.log.error(err)
    return reply.code(500).send({ error: message })
  }
})

const port = Number(process.env.API_PORT || 4000)
app.listen({ port, host: '0.0.0.0' }).catch((err) => {
  console.error(err)
  process.exit(1)
})
