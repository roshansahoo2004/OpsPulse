import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { authRoutes } from './routes/auth.js'
import { serviceRoutes } from './routes/services.js'
import { incidentRoutes } from './routes/incidents.js'
import { dashboardRoutes } from './routes/dashboard.js'
import { errors } from './middleware/errors.js'

export function createApp(options) {
  const app = express()
  if (options.production) app.set('trust proxy', 'loopback')
  app.use(helmet(options.production ? {} : { strictTransportSecurity: false }))
  app.use(cookieParser())
  app.use(express.json({ limit: '8kb' }))
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', authRoutes(options))
  app.use('/api/services', serviceRoutes(options))
  app.use('/api/incidents', incidentRoutes(options))
  app.use('/api/dashboard', dashboardRoutes(options))
  app.use(errors)
  return app
}
