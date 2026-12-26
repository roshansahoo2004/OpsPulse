import { rateLimit } from 'express-rate-limit'
import { serviceError } from './errors.js'

const busy = () => serviceError(429,'LIMITED','Please try again later.')

export function ownerLimit(limit = 10) {
  return rateLimit({
    windowMs: 60_000, limit, keyGenerator: req => req.user.id,
    legacyHeaders: false, standardHeaders: true,
    handler(req,res,next) { next(busy()) }
  })
}

// The app runs in one process. Share capacity across DNS validation and checks.
export function capacity() {
  const owners = new Map()
  const checks = new Set()
  let total = 0
  return async function run(owner, service, operation) {
    const count = owners.get(owner) || 0
    if (total >= 8 || count >= 2 || checks.has(service)) throw busy()
    total++
    owners.set(owner, count + 1)
    if (service) checks.add(service)
    try {
      return await operation()
    } finally {
      total--
      if (service) checks.delete(service)
      const remaining = owners.get(owner) - 1
      if (remaining) owners.set(owner, remaining)
      else owners.delete(owner)
    }
  }
}
