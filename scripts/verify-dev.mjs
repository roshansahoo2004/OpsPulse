import assert from 'node:assert/strict'
import { loadEnvFile } from 'node:process'
import { existsSync } from 'node:fs'

const file = new URL('../server/.env', import.meta.url)
if (existsSync(file)) loadEnvFile(file)
const origin = process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173'
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/)

async function check(path, type, validate, status = 200) {
  const response = await fetch(origin + path, {
    signal: AbortSignal.timeout(5000), redirect: 'error'
  })
  assert.equal(response.status, status, path)
  assert.ok(response.headers.get('content-type')?.includes(type), path)
  assert.ok(validate(await response.text()), path)
  console.log('OK', path)
}

await check('/', 'text/html', html => html.includes('id="root"') && html.includes('/src/main.jsx'))
await check('/src/main.jsx', 'javascript', source => source.includes('createRoot') && source.includes('App.jsx'))
await check('/api/health', 'application/json', body => JSON.parse(body).status === 'ok')
await check('/api/auth/me', 'application/json', body => Boolean(JSON.parse(body).error), 401)
