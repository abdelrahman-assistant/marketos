/**
 * Cron trigger worker: runs the PortfolioHub publishing queue every 10 minutes.
 *
 * Calls the main worker's /api/cron/run endpoint with the CRON_API_KEY secret.
 */
export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(run(env))
  },
}

async function run(env) {
  try {
    const origin = env.MARKETOS_ORIGIN || 'https://www.marktos.online'
    const res = await fetch(`${origin}/api/cron/run`, {
      headers: { Authorization: `Bearer ${env.CRON_API_KEY || ''}` },
    })
    if (!res.ok) {
      console.error('cron run failed:', res.status, (await res.text()).slice(0, 500))
    }
  } catch (err) {
    console.error('cron worker error:', err)
  }
}
