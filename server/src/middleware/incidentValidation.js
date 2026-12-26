import { incidentStatuses, severities } from '../models/Incident.js'
import { serviceError } from './errors.js'

function invalid() {
  throw serviceError(400, 'INVALID_INPUT', 'Invalid incident request.')
}

const isId = value => typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value)
const common = { title: 150, description: 2000, severity: 8 }

export function parseFields(body, create) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length) invalid()
  const limits = create ? { ...common, serviceId: 24 } : { ...common, status: 13, resolutionNotes: 2000 }
  const fields = {}
  for (const [key, raw] of Object.entries(body)) {
    if (!Object.hasOwn(limits, key) || typeof raw !== 'string' || raw.length > limits[key] || raw.includes('\0')) invalid()
    const value = raw.trim()
    if (key === 'title' && !value) invalid()
    if (key === 'severity' && !severities.includes(value)) invalid()
    if (key === 'status' && !incidentStatuses.includes(value)) invalid()
    fields[key] = value
  }
  if (create && (!isId(fields.serviceId) || !fields.title || !fields.severity)) invalid()
  return fields
}

export function incidentFields(req, res, next) {
  req.fields = parseFields(req.body, req.method === 'POST')
  next()
}

export function incidentId(req, res, next, id) {
  if (!isId(id)) invalid()
  next()
}

export function incidentList(req, res, next) {
  const query = req.query
  for (const [key, value] of Object.entries(query)) {
    if (!['page','limit','q','serviceId','severity','status'].includes(key) || typeof value !== 'string') invalid()
  }
  const { page = '1', limit = '20', q = '', serviceId, severity, status } = query
  if (!/^[1-9]\d{0,3}$/.test(page) || +page > 1000 || !/^[1-9]\d?$/.test(limit) ||
      +limit > 50 || q.length > 100 || q.includes('\0')) invalid()
  const filter = {}
  if (serviceId !== undefined) {
    if (!isId(serviceId)) invalid()
    filter.serviceId = serviceId
  }
  if (severity !== undefined) {
    if (!severities.includes(severity)) invalid()
    filter.severity = severity
  }
  if (status !== undefined) {
    if (!incidentStatuses.includes(status)) invalid()
    filter.status = status
  }
  if (q.trim()) {
    const literal = new RegExp(q.trim().replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&'),'i')
    filter.$or = [{ title: literal }, { description: literal }, { serviceNameSnapshot: literal }]
  }
  req.list = { filter, page: Number(page), limit: Number(limit) }
  next()
}
