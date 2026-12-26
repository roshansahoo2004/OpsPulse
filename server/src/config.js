import { randomBytes } from 'node:crypto'

export function config(dev = false, env = process.env) {
  const production = env.NODE_ENV === 'production'
  const port = Number(env.PORT || 3000)
  const origin = env.CLIENT_ORIGIN || 'http://127.0.0.1:5173'
  const uri = env.MONGO_URI || (production ? '' : 'mongodb://127.0.0.1:27017/opspulse_dev')
  const ttl = Number(env.JWT_TTL_SECONDS || 900)
  const secret = env.JWT_SECRET || (dev && randomBytes(32).toString('hex'))
  if (dev && production) throw Error('Invalid mode')
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid port')
  if (!Number.isInteger(ttl) || ttl < 1 || ttl > 3600) throw Error('Invalid lifetime')
  if (!secret || Buffer.byteLength(secret) < 32) throw Error('Invalid secret')
  if (new URL(origin).origin !== origin || !(production
    ? origin.startsWith('https://')
    : /^http:\/\/127\.0\.0\.1:\d+$/.test(origin))) throw Error('Invalid origin')
  if (!/^mongodb(?:\+srv)?:\/\//.test(uri) ||
      (production && !/^mongodb(?:\+srv)?:\/\/[^/?]+\/(?!opspulse_dev(?:\?|$)|opspulse_test_)[\w-]+(?:\?.*)?$/i.test(uri)) ||
      (!production && !/^mongodb:\/\/127\.0\.0\.1:\d+\/opspulse_dev$/.test(uri))) {
    throw Error('Invalid MongoDB URI')
  }
  return { production, port, origin, uri, ttl, secret }
}
