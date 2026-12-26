import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createApp } from '../src/app.js'

export const fields = { name: 'API', environment: 'production', url: 'https://example.org' }

export async function fixture(t, network = {}) {
  const origin = 'http://127.0.0.1:5173'
  let lookups = 0
  const app = createApp({ secret: randomBytes(32).toString('hex'), ttl: 900, origin,
    network: {
      resolver: () => ({
        resolve4: async () => { lookups++; return ['8.8.8.8'] },
        resolve6: async () => [], cancel() {}
      }), ...network
    }
  })
  const server = app.listen(0, '127.0.0.1')
  await once(server,'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  async function client(prefix = 'services') {
    const jar = {}
    async function send(path, method, body, headers, signal) {
      const response = await fetch(base + path, {
        signal, method, body: JSON.stringify(body), headers: {
          origin, 'content-type':'application/json', 'x-csrf-token': jar.csrf || '',
          cookie: Object.entries(jar).map(pair => pair.join('=')).join('; '), ...headers
        }
      })
      for (const line of response.headers.getSetCookie()) {
        const [key,value] = line.split(';')[0].split('=')
        jar[key] = value
      }
      return { status: response.status, ...response.status === 204 ? {} : await response.json() }
    }
    await send('auth/csrf','GET')
    const result = await send('auth/register','POST',{ email: crypto.randomUUID()+'@example.org', password: crypto.randomUUID() })
    if (result.status !== 201) throw Error('Fixture registration failed')
    return (method, path = '', body, headers, signal) => send(prefix + path, method, body, headers, signal)
  }
  return { client, lookups: () => lookups }
}
