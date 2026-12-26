import { Incident, incidentStatuses, severities } from '../models/Incident.js'
import { Service, statuses } from '../models/Service.js'
import { visibleLinks } from './incidentLinks.js'

const buckets = keys => Object.fromEntries(keys.map(key => [key, 0]))
const options = { timeoutMS: 2000 }

export async function dashboardStats(ownerId) {
  // Mongoose does not cast aggregation inputs. Use the authenticated ObjectId directly.
  const services = { total: 0, ...buckets(statuses) }
  const incidents = {
    total: 0, active: 0, resolved: 0, criticalActive: 0,
    bySeverity: buckets(severities), byStatus: buckets(incidentStatuses)
  }
  const serviceCounts = await Service.aggregate([
    { $match: { ownerId } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]).option(options)
  for (const { _id, count } of serviceCounts) {
    services.total += count
    services[_id] = count
  }

  const incidentCounts = await Incident.aggregate([
    { $match: { ownerId } },
    { $group: { _id: { severity: '$severity', status: '$status' }, count: { $sum: 1 } } }
  ]).option(options)
  for (const { _id: { status, severity }, count } of incidentCounts) {
    incidents.total += count
    incidents.bySeverity[severity] += count
    incidents.byStatus[status] += count
    if (severity === 'critical' && status !== 'resolved') incidents.criticalActive += count
  }
  incidents.resolved = incidents.byStatus.resolved
  incidents.active = incidents.byStatus.open + incidents.byStatus.investigating

  const recentIncidents = await Incident.find({ ownerId })
    .sort({ createdAt: -1, _id: -1 }).limit(5)
    .select('title severity status serviceId serviceNameSnapshot createdAt').setOptions(options).lean()
  await visibleLinks(ownerId, recentIncidents)
  const recentlyCheckedServices = await Service.find({ ownerId, lastCheckedAt: { $ne: null } })
    .sort({ lastCheckedAt: -1, _id: -1 }).limit(5)
    .select('name environment status responseTimeMs lastCheckedAt').setOptions(options).lean()
  return { services, incidents, recentIncidents, recentlyCheckedServices }
}
