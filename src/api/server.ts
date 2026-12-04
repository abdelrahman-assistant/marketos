import Fastify from 'fastify'
import { getCtx } from './context'
import { getHandler, registerHandlers } from './rpc'
import { signUploadsDeep } from '@/lib/upload-sign'
import { adminHandlers } from './handlers/admin'
import { appHandlers } from './handlers/app'
import { authHandlers } from './handlers/auth'
import { billingHandlers } from './handlers/billing'
import { calendarHandlers } from './handlers/calendar'
import { campaignHandlers } from './handlers/campaign'
import { connectLinksHandlers } from './handlers/connect-links'
import { contentLibraryHandlers } from './handlers/content-library'
import { contentSharesHandlers } from './handlers/content-shares'
import { reportsHandlers } from './handlers/reports'
import { analyticsHandlers } from './handlers/analytics'
import { audienceHandlers } from './handlers/audience'
import { mypostsHandlers } from './handlers/myposts'
import { inboxHandlers } from './handlers/inbox'
import { postopsHandlers } from './handlers/postops'
import { slotsHandlers } from './handlers/slots'
import { plannerHandlers } from './handlers/planner'
import { clientApprovalHandlers, startApprovalWorker } from './handlers/client-approval'
import { contentWorkflowHandlers } from './handlers/content-workflow'
import { contentHandlers } from './handlers/content'
import { dashboardHandlers } from './handlers/dashboard'
import { mcpHandlers } from './handlers/mcp'
import { mediaHandlers } from './handlers/media'
import { mediaFileHandlers } from './handlers/mediaFile'
import { membersHandlers } from './handlers/members'
import { notificationHandlers } from './handlers/notifications'
import { planningDocumentsHandlers } from './handlers/planning-documents'
import { planningHandlers } from './handlers/planning'
import { referralsHandlers } from './handlers/referrals'
import { resendVerificationHandlers } from './handlers/resend-verification'
import { routesHandlers } from './handlers/routes'
import { onboardingHandlers } from './handlers/onboarding'
import { sharedLinksHandlers } from './handlers/shared-links'
import { publishingHandlers } from './handlers/publishing'
import { socialHandlers } from './handlers/social'
import { aiHandlers } from './handlers/ai'
import { prefsHandlers } from './handlers/prefs'
import { startPublishWorker } from '@/lib/publishing/worker'
import { settingsHandlers } from './handlers/settings'
import { strategyCommentsHandlers } from './handlers/strategy-comments'
import { strategySharesHandlers } from './handlers/strategy-shares'
import { strategyTemplatesHandlers } from './handlers/strategy-templates'
import { strategyHandlers } from './handlers/strategy'
import { subscriptionsHandlers } from './handlers/subscriptions'
import { swotHandlers } from './handlers/swot'
import { tasksHandlers } from './handlers/tasks'
import { ideasHandlers } from './handlers/ideas'
import { workspaceHandlers } from './handlers/workspace'








registerHandlers('admin', adminHandlers)
registerHandlers('app', appHandlers)
registerHandlers('auth', authHandlers)
registerHandlers('billing', billingHandlers)
registerHandlers('calendar', calendarHandlers)
registerHandlers('campaign', campaignHandlers)
registerHandlers('connect-links', connectLinksHandlers)
registerHandlers('content-library', contentLibraryHandlers)
registerHandlers('content-shares', contentSharesHandlers)
registerHandlers('client-approval', clientApprovalHandlers)
registerHandlers('planner', plannerHandlers)
registerHandlers('reports', reportsHandlers)
registerHandlers('analytics', analyticsHandlers)
registerHandlers('audience', audienceHandlers)
registerHandlers('myposts', mypostsHandlers)
registerHandlers('inbox', inboxHandlers)
registerHandlers('postops', postopsHandlers)
registerHandlers('slots', slotsHandlers)
registerHandlers('content-workflow', contentWorkflowHandlers)
registerHandlers('content', contentHandlers)
registerHandlers('dashboard', dashboardHandlers)
registerHandlers('mcp', mcpHandlers)
registerHandlers('media', mediaHandlers)
registerHandlers('mediaFile', mediaFileHandlers)
registerHandlers('members', membersHandlers)
registerHandlers('notifications', notificationHandlers)
registerHandlers('planning-documents', planningDocumentsHandlers)
registerHandlers('planning', planningHandlers)
registerHandlers('referrals', referralsHandlers)
registerHandlers('resend-verification', resendVerificationHandlers)
registerHandlers('routes', routesHandlers)
registerHandlers('shared-links', sharedLinksHandlers)
registerHandlers('publishing', publishingHandlers)
registerHandlers('social', socialHandlers)
registerHandlers('ai', aiHandlers)
registerHandlers('prefs', prefsHandlers)
registerHandlers('onboarding', onboardingHandlers)
registerHandlers('settings', settingsHandlers)
registerHandlers('strategy-comments', strategyCommentsHandlers)
registerHandlers('strategy-shares', strategySharesHandlers)
registerHandlers('strategy-templates', strategyTemplatesHandlers)
registerHandlers('strategy', strategyHandlers)
registerHandlers('subscriptions', subscriptionsHandlers)
registerHandlers('swot', swotHandlers)
registerHandlers('tasks', tasksHandlers)
registerHandlers('ideas', ideasHandlers)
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
    let result = await handler(ctx, ...args)
    // Public (share-page) handlers: private uploads get short-lived signed URLs.
    if (/^getPublic|^getShareLinkBySlug$|^publicContent$/.test(fn)) result = signUploadsDeep(result)
    return reply.send({ result: result === undefined ? null : result })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal error'
    if (message === 'Unauthorized' || message === 'Forbidden') console.warn('[security]', message === 'Forbidden' ? 'http_403' : 'http_401', JSON.stringify({ rpc: `${module}.${fn}`, userId: ctx?.user?.id ?? null }))
    if (message === 'Unauthorized') return reply.code(401).send({ error: message })
    if (message === 'Forbidden') return reply.code(403).send({ error: message })
    if (/not found/i.test(message)) return reply.code(404).send({ error: message })
    req.log.error(err)
    return reply.code(500).send({ error: message })
  }
})

const port = Number(process.env.API_PORT || 4000)
startPublishWorker()
startApprovalWorker()
app.listen({ port, host: '0.0.0.0' }).catch((err) => {
  console.error(err)
  process.exit(1)
})
