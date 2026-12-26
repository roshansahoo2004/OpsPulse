import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'

export function cookieOptions(settings) {
  return { httpOnly: true, secure: settings.production, sameSite: 'lax', path: '/' }
}

export function issueSession(res, user, settings) {
  const token = jwt.sign({ sub: user.id, version: user.version }, settings.secret, {
    algorithm: 'HS256', expiresIn: settings.ttl, jwtid: crypto.randomUUID()
  })
  res.cookie('session', token, { ...cookieOptions(settings), maxAge: settings.ttl * 1000 })
  return token
}

export function authenticated(settings) {
  return async (req, res, next) => {
    const deny = () => res.status(401).json({ error: 'Please sign in.' })
    let claims
    try {
      claims = jwt.verify(req.cookies.session, settings.secret, { algorithms: ['HS256'] })
    } catch {
      return deny()
    }
    if (!Number.isInteger(claims.exp) || !Number.isInteger(claims.version) ||
        !/^[a-f0-9]{24}$/.test(claims.sub)) return deny()
    req.user = await User.findOne({ _id: claims.sub, version: claims.version })
    if (!req.user) return deny()
    next()
  }
}
