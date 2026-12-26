import { Router } from 'express'
import { authenticated } from '../middleware/auth.js'
import { protect } from '../middleware/csrf.js'
import { ownerLimit } from '../middleware/checkLimits.js'
import { incidentFields, incidentId, incidentList } from '../middleware/incidentValidation.js'
import * as incidents from '../controllers/incidents.js'

export function incidentRoutes(settings) {
  const router = Router()
  router.use(authenticated(settings), protect(settings))
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  router.param('id', incidentId)
  const writes = ownerLimit(60)
  router.post('/', writes, incidentFields, incidents.create)
  router.get('/', ownerLimit(60), incidentList, incidents.list)
  router.get('/:id', incidents.get)
  router.patch('/:id', writes, incidentFields, incidents.update)
  router.delete('/:id', writes, incidents.remove)
  return router
}
