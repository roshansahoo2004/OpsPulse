import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { User, hashPassword, matches } from '../models/User.js'
import { authenticated, cookieOptions, issueSession } from '../middleware/auth.js'
import { issueCsrf, protect } from '../middleware/csrf.js'

function credentials(req, res, next) {
  const { email, password } = req.body || {}
  if (typeof email !== 'string' || email.length > 254 ||
      !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.trim()) ||
      typeof password !== 'string' || password.length < 10 || password.length > 128) {
    return res.status(400).json({ error: 'Enter a valid email and a 10–128 character password.' })
  }
  req.credentials = { email: email.trim().toLowerCase(), password }
  next()
}

export function authRoutes(settings) {
  const router = Router()
  const requireUser = authenticated(settings)
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again later.' }
  })
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  router.use(protect(settings))
  router.get('/csrf', (req, res) => {
    const token = issueCsrf(res, settings, req.cookies.session, req.cookies.browser)
    res.json({ token })
  })

  function signedIn(res, user, status) {
    const session = issueSession(res, user, settings)
    issueCsrf(res, settings, session)
    res.status(status).json({ user: { email: user.email } })
  }

  router.post('/register', limit, credentials, async (req, res) => {
    const { email, password } = req.credentials
    const user = await User.create({ email, passwordHash: await hashPassword(password) })
    signedIn(res, user, 201)
  })
  router.post('/login', limit, credentials, async (req, res) => {
    const { email, password } = req.credentials
    const user = await User.findOne({ email }).select('+passwordHash')
    if (!await matches(password, user?.passwordHash)) {
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }
    signedIn(res, user, 200)
  })
  router.get('/me', requireUser, (req, res) => res.json({ user: { email: req.user.email } }))
  router.post('/logout', requireUser, async (req, res) => {
    await User.updateOne({ _id: req.user.id, version: req.user.version }, { $inc: { version: 1 } })
    res.clearCookie('session', cookieOptions(settings))
    issueCsrf(res, settings)
    res.json({ user: null })
  })
  return router
}
