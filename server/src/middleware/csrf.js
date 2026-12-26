import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { cookieOptions } from './auth.js'

const nonce = () => randomBytes(32).toString('hex')

function sign(settings, browser, session, value) {
  return createHmac('sha256', settings.secret)
    .update(JSON.stringify(['csrf', browser, session, value])).digest('hex')
}

export function issueCsrf(res, settings, session = '', browser = nonce()) {
  const value = nonce()
  const token = value + '.' + sign(settings, browser, session, value)
  res.cookie('browser', browser, cookieOptions(settings))
  res.cookie('csrf', token, cookieOptions(settings))
  return token
}

export function protect(settings) {
  return (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') return next()
    const { browser, session = '', csrf } = req.cookies
    const deny = () => res.status(403).json({ error: 'Refresh the page and try again.' })
    if (req.get('origin') !== settings.origin || !/^[a-f0-9]{64}$/.test(browser) ||
        !/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(csrf) || req.get('x-csrf-token') !== csrf) {
      return deny()
    }
    const [value, signature] = csrf.split('.')
    const expected = sign(settings, browser, session, value)
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) return deny()
    next()
  }
}
