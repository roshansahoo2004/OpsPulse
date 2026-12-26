import mongoose from 'mongoose'
import { User } from './models/User.js'
import { Service } from './models/Service.js'
import { Incident } from './models/Incident.js'
import { repairLinks } from './services/incidentLinks.js'

export async function connect(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  await Promise.all([User.init(), Service.init(), Incident.init()])
  await repairLinks()
}

export function disconnect() {
  return mongoose.disconnect()
}
