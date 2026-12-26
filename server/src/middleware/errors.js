import { BlockedTarget, ResolutionError } from '../utils/target.js'

class ServiceError extends Error {}

export function serviceError(status, code, message) {
  return Object.assign(new ServiceError(message), { status, code })
}

export function errors(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error instanceof ServiceError) {
    return res.status(error.status).json({ error: error.message, code: error.code })
  }
  if (error instanceof BlockedTarget || error instanceof ResolutionError || error.name === 'TimeoutError') {
    return res.status(422).json({ error: 'Target unavailable.', code: 'INVALID_TARGET' })
  }
  if (error.code === 11000) return res.status(409).json({ error: 'Email already registered.' })
  if (error.status === 413) return res.status(413).json({ error: 'Request too large.' })
  if (error.status >= 400 && error.status < 500) {
    return res.status(400).json({ error: 'Invalid request.' })
  }
  res.status(500).json({ error: 'Unable to process the request.' })
}
