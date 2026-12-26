import { Incident } from '../models/Incident.js'
import { serviceError } from '../middleware/errors.js'
import { capacity } from '../middleware/checkLimits.js'
import { createIncident, visibleLinks, serviceExists } from '../services/incidentLinks.js'
import { transition } from '../services/incidentLifecycle.js'

const owned = req => ({ ownerId: req.user._id, _id: req.params.id })
const lists = capacity()
const options = { timeoutMS: 2000 }
function found(record) {
  if (!record) throw serviceError(404, 'NOT_FOUND', 'Incident not found.')
  return record
}

export async function create(req, res) {
  const incident = await createIncident(req.user._id, req.fields)
  res.status(201).json({ incident })
}

export async function list(req, res) {
  const { filter, page, limit } = req.list
  const ownerId = req.user._id
  const query = { ...filter, ownerId }
  const result = await lists(req.user.id, null, async () => {
    if (filter.serviceId && !await serviceExists(ownerId, filter.serviceId)) {
      return { items: [], total: 0, page, limit }
    }
    const items = await Incident.find(query).sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit).limit(limit).setOptions(options)
    const total = await Incident.countDocuments(query).setOptions(options)
    await visibleLinks(ownerId, items)
    return { items, total, page, limit }
  })
  res.json(result)
}

export async function get(req, res) {
  const incident = found(await Incident.findOne(owned(req)))
  await visibleLinks(req.user._id, [incident])
  res.json({ incident })
}

export async function update(req, res) {
  const query = owned(req)
  const current = found(await Incident.findOne(query).select('status __v'))
  const changes = transition(current.status, req.fields)
  const incident = await Incident.findOneAndUpdate(
    { ...query, __v: current.__v }, { $set: changes, $inc: { __v: 1 } },
    { returnDocument: 'after', runValidators: true })
  if (!incident) throw serviceError(409, 'STALE', 'Incident changed. Reload and try again.')
  await visibleLinks(req.user._id, [incident])
  res.json({ incident })
}

export async function remove(req, res) {
  found(await Incident.findOneAndDelete(owned(req)))
  res.status(204).end()
}
