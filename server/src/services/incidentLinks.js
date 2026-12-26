import { Incident } from '../models/Incident.js'
import { Service } from '../models/Service.js'
import { serviceError } from '../middleware/errors.js'

// One server process. Only competing operations on the same owner's service conflict.
const busy = new Set()
async function exclusive(ownerId, serviceId, operation) {
  const key = ownerId + ':' + serviceId.toLowerCase()
  if (busy.has(key)) throw serviceError(409, 'SERVICE_BUSY', 'Service is changing. Retry shortly.')
  if (busy.size >= 32) throw serviceError(429, 'LIMITED', 'Please try again later.')
  busy.add(key)
  try {
    return await operation()
  } finally {
    busy.delete(key)
  }
}

// Serialize the count and insert for each owner in this single server instance.
const creating = new Set()
const maxIncidents = 50_000

export function createIncident(ownerId, fields) {
  return exclusive(ownerId, fields.serviceId, async () => {
    const key = String(ownerId)
    if (creating.has(key)) throw serviceError(409, 'CREATE_BUSY', 'Retry after the current creation finishes.')
    creating.add(key)
    try {
      const service = await Service.findOne({ ownerId, _id: fields.serviceId }).select('name')
      if (!service) throw serviceError(404, 'NOT_FOUND', 'Service not found.')
      const count = await Incident.countDocuments({ ownerId }).limit(maxIncidents).setOptions({ timeoutMS: 2000 })
      if (count >= maxIncidents) throw serviceError(409, 'INCIDENT_LIMIT', 'Incident limit reached.')
      return await Incident.create({ ...fields, ownerId, serviceNameSnapshot: service.name })
    } finally {
      creating.delete(key)
    }
  })
}

const detach = { $set: { serviceId: null }, $inc: { __v: 1 } }

export function serviceExists(ownerId, serviceId) {
  return Service.exists({ ownerId, _id: serviceId }).setOptions({ timeoutMS: 2000 })
}

async function detachLinks(ownerId, serviceId) {
  return Incident.updateMany({ ownerId, serviceId }, detach, { timestamps: false, timeoutMS: 5000 })
}

export function deleteService(ownerId, serviceId) {
  return exclusive(ownerId, serviceId, async () => {
    const service = await Service.findOneAndDelete({ ownerId, _id: serviceId })
    // A retry can finish a previous interrupted delete without touching foreign data.
    const result = await detachLinks(ownerId, serviceId)
    if (!service && !result.matchedCount) throw serviceError(404, 'NOT_FOUND', 'Service not found.')
  })
}

// Bound checks to one page and never populate another owner's service.
export async function visibleLinks(ownerId, items) {
  const ids = items.map(item => item.serviceId).filter(Boolean)
  if (!ids.length) return items
  const services = await Service.find({ ownerId, _id: { $in: ids } }).select('_id').lean().setOptions({timeoutMS:2000})
  const live = new Set(services.map(item => String(item._id)))
  for (const item of items) {
    if (!live.has(String(item.serviceId))) item.serviceId = null
  }
  return items
}

// A crash after removing a service may interrupt its detach. Run before listening.
export async function repairLinks() {
  let last
  while (true) {
    const page = await Incident.find({ serviceId: { $ne: null }, ...(last && { _id: { $gt: last } }) })
      .sort({ _id: 1 }).limit(100).select('ownerId serviceId').lean()
    if (!page.length) return
    const services = await Service.find({ _id: { $in: page.map(row => row.serviceId) } }).select('ownerId').lean()
    const owners = new Map(services.map(row => [String(row._id),String(row.ownerId)]))
    const repairs = page.filter(row => owners.get(String(row.serviceId)) !== String(row.ownerId))
      .map(({_id,ownerId,serviceId}) => ({
        updateOne: { filter: { _id, ownerId, serviceId }, update: detach, timestamps: false }
      }))
    if (repairs.length) await Incident.bulkWrite(repairs)
    last = page.at(-1)._id
  }
}
