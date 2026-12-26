import { serviceError } from '../middleware/errors.js'

export function transition(current, fields) {
  const next = fields.status ?? current
  if (current === 'resolved' && next === 'investigating') {
    throw serviceError(409, 'INVALID_TRANSITION', 'Reopen the incident before investigating.')
  }
  if (next !== 'resolved' && Object.hasOwn(fields, 'resolutionNotes')) {
    throw serviceError(400, 'INVALID_INPUT', 'Resolution notes require a resolved incident.')
  }
  if (next === current) return fields
  if (next === 'resolved') return { ...fields, resolvedAt: new Date() }
  if (current === 'resolved') return { ...fields, resolvedAt: null }
  return fields
}
