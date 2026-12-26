import { Router } from 'express'
import { authenticated } from '../middleware/auth.js'
import { ownerLimit } from '../middleware/checkLimits.js'
import { stats } from '../controllers/dashboard.js'

export function dashboardRoutes(settings) {
  const router = Router()
  router.get('/stats', authenticated(settings), ownerLimit(60), stats)
  return router
}
