export function errors(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.code === 11000) return res.status(409).json({ error: 'Email already registered.' })
  if (error.status === 413) return res.status(413).json({ error: 'Request too large.' })
  if (error.status >= 400 && error.status < 500) {
    return res.status(400).json({ error: 'Invalid request.' })
  }
  res.status(500).json({ error: 'Unable to process the request.' })
}
