import { environments, statuses } from '../models/Service.js'
import { parseTarget } from '../utils/target.js'
import { serviceError } from './errors.js'

const invalid = () => { throw serviceError(400,'INVALID_INPUT','Invalid service request.') }

export function emptyBody(req, res, next) {
  if (Object.keys(req.query).length || (req.body === undefined
    ? req.headers['transfer-encoding'] || Number(req.headers['content-length']) > 0
    : !req.body || Array.isArray(req.body) || Object.keys(req.body).length)) invalid()
  next()
}

export function validId(req, res, next, id) {
  if (!/^[a-f\d]{24}$/i.test(id)) invalid()
  next()
}

export function serviceFields(req, res, next) {
  const input = req.body
  if (!input || typeof input !== 'object' || Array.isArray(input) || !Object.keys(input).length) invalid()
  const limits = { name: 100, url: 2048, description: 2000, environment: 20 }
  const fields = {}
  for (const [key,raw] of Object.entries(input)) {
    if (!Object.hasOwn(limits,key) || typeof raw !== 'string' || raw.length > limits[key]) invalid()
    const value = raw.trim()
    if (!value && key !== 'description') invalid()
    if (key === 'environment' && !environments.includes(value)) invalid()
    fields[key] = key === 'url' ? parseTarget(value).href : value
  }
  if (req.method === 'POST' && (!fields.name || !fields.url || !fields.environment)) invalid()
  req.fields = fields
  next()
}

export function listOptions(req, res, next) {
  const query = req.query
  for (const [key,value] of Object.entries(query)) {
    if (!['page','limit','q','environment','status'].includes(key) || typeof value !== 'string') invalid()
  }
  const { page = '1', limit = '20', q = '', environment, status } = query
  if (!/^[1-9]\d{0,3}$/.test(page) || Number(page) > 1000 ||
      !/^[1-9]\d?$/.test(limit) || Number(limit) > 50 || q.length > 100 || q.includes('\0')) invalid()
  const filter = {}
  if (environment !== undefined) {
    if (!environments.includes(environment)) invalid()
    filter.environment = environment
  }
  if (status !== undefined) {
    if (!statuses.includes(status)) invalid()
    filter.status = status
  }
  if (q.trim()) {
    const literal = new RegExp(q.trim().replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&'),'i')
    filter.$or = [{name:literal},{url:literal}]
  }
  req.list = { filter, page: Number(page), limit: Number(limit) }
  next()
}
