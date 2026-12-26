import mongoose from 'mongoose'
import { parseTarget } from '../utils/target.js'

export const environments = ['development', 'staging', 'production']
export const statuses = ['unknown', 'online', 'degraded', 'offline']

const schema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  name: { type: String, trim: true, required: true, maxlength: 100 },
  url: { type: String, required: true, maxlength: 2048, validate: value => parseTarget(value).href === value },
  description: { type: String, trim: true, default: '', maxlength: 2000 },
  environment: { type: String, enum: environments, required: true },
  status: { type: String, enum: statuses, default: 'unknown' },
  responseTimeMs: { type: Number, min: 0, default: null },
  lastCheckedAt: { type: Date, default: null },
  urlRevision: { type: Number, default: 0 }
}, { timestamps: true, bufferCommands: false, toJSON: { transform(doc, data) {
  delete data.urlRevision
  delete data.__v
  return data
} } })

schema.index({ ownerId: 1, createdAt: -1, _id: -1 })
schema.index({ ownerId: 1, status: 1 })
schema.index({ ownerId: 1, lastCheckedAt: -1, _id: -1 })
schema.index({ ownerId: 1, environment: 1 })
export const Service = mongoose.model('Service', schema)
