import mongoose from 'mongoose'

export const severities = ['low', 'medium', 'high', 'critical']
export const incidentStatuses = ['open', 'investigating', 'resolved']

const schema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required() { return this.isNew } },
  serviceNameSnapshot: { type: String, required: true, immutable: true, maxlength: 100 },
  title: { type: String, required: true, trim: true, maxlength: 150 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  severity: { type: String, required: true, enum: severities },
  status: { type: String, enum: incidentStatuses, default: 'open' },
  resolutionNotes: { type: String, trim: true, maxlength: 2000, default: '' },
  resolvedAt: { type: Date, default: null }
}, { timestamps: true, bufferCommands: false, toJSON: { versionKey: false } })

schema.index({ ownerId: 1, createdAt: -1, _id: -1 })
schema.index({ ownerId: 1, serviceId: 1 })
schema.index({ ownerId: 1, severity: 1 })
schema.index({ ownerId: 1, status: 1, severity: 1 })
export const Incident = mongoose.model('Incident', schema)
