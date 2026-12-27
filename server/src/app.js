import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { authRoutes } from './routes/auth.js'
import { serviceRoutes } from './routes/services.js'
import { incidentRoutes } from './routes/incidents.js'
import { dashboardRoutes } from './routes/dashboard.js'
import { errors } from './middleware/errors.js'

const clientDir = fileURLToPath(new URL('../../client/dist/', import.meta.url))

export function checkBuild(dir = clientDir) {
  const entry = statSync(join(dir, 'index.html'))
  if (!entry.isFile() || !entry.size) throw Error('Invalid client build')
}

export function createApp(options, dist = clientDir) {
  const app = express()
  if (options.production) {
    app.set('trust proxy', options.render ? 'loopback, uniquelocal' : 'loopback')
    const trustedPeer = app.get('trust proxy fn')
    // Only the immediate ingress may supply the rightmost forwarded address.
    app.set('trust proxy', (address, hop = 0) => hop === 0 && trustedPeer(address))
  }
  app.use(helmet(options.production
  ? { referrerPolicy: { policy: 'same-origin' } }
  : { strictTransportSecurity: false }))
  app.use(cookieParser())
  app.use(express.json({ limit: '8kb' }))
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', authRoutes(options))
  app.use('/api/services', serviceRoutes(options))
  app.use('/api/incidents', incidentRoutes(options))
  app.use('/api/dashboard', dashboardRoutes(options))
  if (options.production) {
    app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))
    app.use(express.static(dist, { index: false, redirect: false }))
    app.get(/.*/, (req, res, next) => {
      const path = req.path
      if (extname(path) || path.includes('/.') || /^\/assets(?:\/|$)/i.test(path)) return next()
      if (!req.accepts('html') || (path !== '/' && !/\btext\/html\b/i.test(req.get('accept') || ''))) return next()
      res.sendFile(join(dist, 'index.html'))
    })
    app.use((req, res) => res.sendStatus(404))
  }
  app.use(errors)
  return app
}
