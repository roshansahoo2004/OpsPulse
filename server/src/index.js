import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { checkBuild, createApp } from './app.js'
import { config } from './config.js'
import { connect, disconnect } from './db.js'

let api, vite, stopping
async function shutdown() {
  if (stopping) return
  stopping = true
  process.stdin.pause()
  const deadline = setTimeout(() => process.exit(1), 20000)
  deadline.unref()
  try {
    if (api?.listening) {
      const closed = once(api, 'close')
      api.close()
      await closed
    }
    await vite?.close()
  } catch {
    console.error('Server shutdown failed.')
    process.exitCode = 1
  } finally {
    try {
      await disconnect()
    } catch {
      console.error('Database shutdown failed.')
      process.exitCode = 1
    }
  }
}

try {
  const dev = process.argv.includes('--dev')
  const settings = config(dev)
  if (settings.production) checkBuild()
  await connect(settings.uri)
  api = createApp(settings).listen(settings.port, settings.host)
  await once(api, 'listening')
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
  console.log('API listening on port', settings.port)
  if (dev) {
    const { createServer } = await import('vite')
    vite = await createServer({
      root: fileURLToPath(new URL('../../client/', import.meta.url)),
      server: { port: Number(new URL(settings.origin).port) }
    })
    await vite.listen()
    vite.printUrls()
    for (const base of ['http://127.0.0.1:' + settings.port, settings.origin]) {
      const response = await fetch(base + '/api/health', { signal: AbortSignal.timeout(5000) })
      if (!response.ok || (await response.json()).status !== 'ok') throw Error('Health check')
      console.log(base + '/api/health OK')
    }
    if (process.stdin.isTTY) {
      console.log('Enter q to stop both servers.')
      process.stdin.on('data', input => {
        if (input.toString().trim() === 'q') shutdown()
      })
    }
  }
} catch {
  console.error('Startup failed. Check configuration, client build, MongoDB and available ports.')
  process.exitCode = 1
  await shutdown()
}
