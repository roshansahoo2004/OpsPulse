import { Service } from '../models/Service.js'
import { deleteService } from '../services/incidentLinks.js'
import { serviceError } from '../middleware/errors.js'
import { resolveTarget } from '../services/resolveTarget.js'
import { checkHealth } from '../services/healthCheck.js'
import { capacity } from '../middleware/checkLimits.js'

// Driver deadline includes server selection, connection checkout and I/O.
const databaseOptions = { timeoutMS: 2000 }

const owned = req => ({ _id: req.params.id, ownerId: req.user._id })
const stale = () => serviceError(409,'STALE','Service changed. Try again.')
function found(item) {
  if (!item) throw serviceError(404,'NOT_FOUND','Service not found.')
  return item
}

export function serviceController(run, network = {}) {
  const listCapacity = capacity()

  async function validate(req, res) {
    const client = new AbortController()
    const cancel = () => client.abort()
    if (res.destroyed) cancel()
    res.once('close', cancel)
    try {
      const signal = AbortSignal.any([client.signal, AbortSignal.timeout(5000)])
      await run(req.user.id, null, () => resolveTarget(new URL(req.fields.url), signal, network.resolver))
      signal.throwIfAborted()
    } finally {
      res.off('close', cancel)
    }
  }

  return {
    async create(req,res) {
      await validate(req, res)
      const service = await Service.create({ ...req.fields, ownerId: req.user._id })
      res.status(201).json({ service })
    },
    async list(req,res) {
      const {filter,page,limit} = req.list
      const query = { ...filter, ownerId: req.user._id }
      const pageData = await listCapacity(req.user.id, null, async () => {
        const items = await Service.find(query).sort({ createdAt: -1, _id: -1 })
          .skip((page-1)*limit).limit(limit).setOptions(databaseOptions)
        const total = await Service.countDocuments(query).setOptions(databaseOptions)
        return { items, total, page, limit }
      })
      res.json(pageData)
    },
    async get(req,res) {
      res.json({ service: found(await Service.findOne(owned(req))) })
    },
    async update(req,res) {
      const query = owned(req)
      const current = found(await Service.findOne(query))
      const update = { $set: req.fields }
      if (req.fields.url && req.fields.url !== current.url) {
        await validate(req, res)
        Object.assign(update.$set, {status:'unknown',responseTimeMs:null,lastCheckedAt:null})
        update.$inc = { urlRevision: 1 }
      }
      const service = await Service.findOneAndUpdate(
        { ...query, urlRevision: current.urlRevision }, update, { returnDocument:'after', runValidators:true })
      if (!service) throw stale()
      res.json({ service })
    },
    async check(req,res) {
      const query = owned(req)
      const current = found(await Service.findOne(query))
      const client = new AbortController()
      const cancel = () => client.abort()
      if (res.destroyed) return
      res.once('close', cancel)
      try {
        const service = await run(req.user.id, current.id, async () => {
          const observation = await checkHealth(current.url, network, client.signal)
          client.signal.throwIfAborted()
          // Revision prevents an A -> B -> A edit from accepting A's old result.
          return Service.findOneAndUpdate(
            { ...query, url: current.url, urlRevision: current.urlRevision },
            { $set: observation }, { ...databaseOptions, returnDocument:'after', runValidators:true })
        })
        if (!service) throw stale()
        res.json({ service })
      } finally {
        res.off('close', cancel)
      }
    },
    async remove(req,res) {
      await deleteService(req.user._id, req.params.id)
      res.status(204).end()
    }
  }
}
