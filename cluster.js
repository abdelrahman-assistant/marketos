// Runs the Next standalone server on every available core. Node is single
// threaded, so one process can only ever use one of the VPS's vCPUs.
const cluster = require('cluster')
const workers = Math.max(1, parseInt(process.env.WEB_CONCURRENCY || '2', 10))

if (cluster.isPrimary) {
  let stopping = false
  for (let i = 0; i < workers; i++) cluster.fork()
  cluster.on('exit', (worker, code) => {
    if (stopping) return
    console.error(`[cluster] worker ${worker.process.pid} exited (${code}), restarting`)
    setTimeout(() => cluster.fork(), 500)
  })
  const stop = () => {
    stopping = true
    for (const id in cluster.workers) cluster.workers[id].process.kill('SIGTERM')
    setTimeout(() => process.exit(0), 3000)
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
} else {
  require('./server.js')
}
