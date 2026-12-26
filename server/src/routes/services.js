import { Router } from 'express'
import { authenticated } from '../middleware/auth.js'
import { protect } from '../middleware/csrf.js'
import { ownerLimit, capacity } from '../middleware/checkLimits.js'
import { serviceFields, validId, listOptions, emptyBody } from '../middleware/serviceValidation.js'
import { serviceController } from '../controllers/services.js'

export function serviceRoutes(settings) {
  const router = Router()
  const controller = serviceController(capacity(), settings.network)
  const saves = ownerLimit()
  router.use(authenticated(settings), protect(settings))
  router.use((req,res,next) => {
    res.set('Cache-Control','no-store')
    next()
  })
  router.param('id', validId)
  router.post('/', serviceFields, saves, controller.create)
  router.get('/', ownerLimit(60), listOptions, controller.list)
  router.get('/:id', controller.get)
  router.patch('/:id', serviceFields, (req,res,next) =>
    req.fields.url ? saves(req,res,next) : next(), controller.update)
  router.delete('/:id', controller.remove)
  router.post('/:id/check', emptyBody, ownerLimit(), controller.check)
  return router
}
