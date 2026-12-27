import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'
import { checkBuild, createApp } from '../src/app.js'
import { config } from '../src/config.js'
import { cleanup, open } from './database.js'

const env = {
  NODE_ENV: 'production', RENDER: 'true', PORT: '10000',
  CLIENT_ORIGIN: 'https://app.example.org',
  MONGO_URI: 'mongodb+srv://example.org/opspulse_prod?retryWrites=true&w=majority',
  JWT_SECRET: randomBytes(32).toString('hex')
}

test('production requires explicit safe settings and keeps development on loopback', () => {
  for (const override of [
    { NODE_ENV: '' }, { PORT: '65536' }, { PORT: '0' }, { PORT: '1.5' },
    { CLIENT_ORIGIN: '' }, { CLIENT_ORIGIN: env.CLIENT_ORIGIN + '/' },
    { CLIENT_ORIGIN: 'https://*.example.org' },
    { JWT_SECRET: '' }, { JWT_SECRET: ' '.repeat(32) },
    { MONGO_URI: 'mongodb+srv://example.org/?retryWrites=true' }
  ]) assert.throws(() => config(false, { ...env, ...override }))
  const settings = config(false, env)
  assert.equal(settings.host, '0.0.0.0')
  assert.equal(settings.port, 10000)
  assert.equal(config(true, {}).host, '127.0.0.1')
})

test('production startup fails closed with a generic error on invalid configuration or database', async () => {
  // Port zero is rejected by the MongoDB driver without contacting a database.
  const invalidDatabase = 'mongodb://127.0.0.1:0/opspulse_prod'
  for (const override of [{ JWT_SECRET: '' }, { MONGO_URI: invalidDatabase }]) {
    const worker = new Worker(new URL('../src/index.js', import.meta.url), {
      env: { ...env, ...override }, stdout: true, stderr: true
    })
    let output = ''
    worker.stdout.on('data', chunk => { output += chunk })
    worker.stderr.on('data', chunk => { output += chunk })
    try {
      const [code] = await once(worker, 'exit', { signal: AbortSignal.timeout(10000) })
      assert.equal(code, 1)
      assert.ok(/^Startup failed\. Check configuration, client build, MongoDB and available ports\.$/.test(output.trim()))
    } finally {
      await worker.terminate()
    }
  }
})

async function listen(t, app) {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  return 'http://127.0.0.1:' + server.address().port
}

test('production serves the Vite entry and assets with distinct HTML, API and missing file responses', async t => {
  const root = fileURLToPath(new URL('../../client/', import.meta.url))
  let dist = join(root, 'dist')
  assert.throws(() => checkBuild(join(dist, 'absent')), /ENOENT/)
  // A clean checkout can run npm test before the first client build.
  if (!existsSync(join(dist, 'index.html'))) {
    dist = await mkdtemp(join(root, '.test-build-'))
    t.after(() => rm(dist, { recursive: true, force: true }))
    const { build } = await import('vite')
    await build({ root, build: { outDir: dist } })
  }
  checkBuild(dist)
  const base = await listen(t, createApp(config(false, env), dist))
  const html = { headers: { accept: 'text/html' } }
  const page = await fetch(base + '/', html)
  assert.equal(page.headers.get('referrer-policy'), 'same-origin')
  assert.match(page.headers.get('content-type'), /text\/html/)
  const entry = await page.text()
  assert.match(entry, /id="root"/)
  for (const [ext, type] of [['js', /javascript/], ['css', /text\/css/]]) {
    const asset = [...entry.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)]
      .find(([, url]) => url.endsWith('.' + ext))
    assert.ok(asset)
    const res = await fetch(base + asset[1])
    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type'), type)
    await res.arrayBuffer()
  }
  assert.equal(await (await fetch(base + '/services', html)).text(), entry)
  assert.deepEqual(await (await fetch(base + '/api/health', html)).json(), { status: 'ok' })
  for (const path of ['/api', '/api/unknown', '/API/unknown']) {
    const res = await fetch(base + path, html)
    assert.equal(res.status, 404)
    assert.deepEqual(await res.json(), { error: 'Not found.' })
  }
  for (const path of ['/assets/missing', '/missing.js', '/.env', '/src/main.jsx']) {
    assert.equal((await fetch(base + path, html)).status, 404)
  }
  assert.equal((await fetch(base + '/services')).status, 404)
  assert.equal((await fetch(base + '/services', { ...html, method: 'POST' })).status, 404)
})

async function writeHeaders(base) {
  const response = await fetch(base + '/api/auth/csrf')
  const { token } = await response.json()
  return {
    origin: env.CLIENT_ORIGIN, 'content-type': 'application/json',
    'x-csrf-token': token,
    cookie: response.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
  }
}

test('production enforces exact origin and CSRF and sets secure cookies behind TLS termination', async t => {
  await open()
  t.after(cleanup)
  const base = await listen(t, createApp(config(false, env)))
  const headers = await writeHeaders(base)
  const register = overrides => fetch(base + '/api/auth/register', {
    method: 'POST', headers: { ...headers, ...overrides },
    body: JSON.stringify({ email: 'deploy@example.org', password: randomBytes(20).toString('hex') })
  })
  for (const override of [
  { origin: env.CLIENT_ORIGIN + '.invalid' },
  { origin: '' },
  { origin: 'null' },
  { 'x-csrf-token': '' }
]) {
    assert.equal((await register(override)).status, 403)
  }
  const response = await register({ 'x-forwarded-proto': 'https' })
  assert.equal(response.status, 201)
  assert.ok(response.headers.has('strict-transport-security'))
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const cookies = response.headers.getSetCookie()
  for (const name of ['session', 'browser', 'csrf']) {
    const cookie = cookies.find(c => c.startsWith(name + '='))
    for (const flag of ['Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/']) {
      assert.ok(cookie?.split('; ').includes(flag), name + ' missing ' + flag)
    }
  }
  const bad = await fetch(base + '/api/auth/login', { method: 'POST', headers, body: '{"private":' })
  assert.equal(bad.status, 400)
  assert.deepEqual(await bad.json(), { error: 'Invalid request.' })
})

test('Render trusts one private peer and preserves auth limits across forwarded prefixes', async t => {
  const app = createApp(config(false, env))
  const trust = app.get('trust proxy fn')
  assert.ok(trust('10.0.0.1', 0))
  assert.ok(!trust('10.0.0.1', 1))
  assert.ok(!trust('192.0.2.1', 0))
  const base = await listen(t, app)
  const headers = await writeHeaders(base)
  const attempt = async address => {
    const response = await fetch(base + '/api/auth/login', {
      method: 'POST', headers: { ...headers, 'x-forwarded-for': address }, body: '{}'
    })
    await response.json()
    return response.status
  }
  for (let n = 1; n <= 30; n++) {
    assert.equal(await attempt('192.0.2.' + n + ', 198.51.100.1'), 400)
  }
  assert.equal(await attempt('198.51.100.1'), 429)
  assert.equal(await attempt('198.51.100.2'), 400)
})
