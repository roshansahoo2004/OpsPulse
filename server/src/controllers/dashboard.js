import { dashboardStats } from '../services/dashboardStats.js'
import { capacity } from '../middleware/checkLimits.js'
import { serviceError } from '../middleware/errors.js'

const run = capacity()

export async function stats(req, res) {
  if (Object.keys(req.query).length) {
    throw serviceError(400, 'INVALID_INPUT', 'Dashboard does not accept filters.')
  }
  res.set('Cache-Control', 'no-store')
  res.json(await run(req.user.id, null, () => dashboardStats(req.user._id)))
}
