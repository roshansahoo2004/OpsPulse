import mongoose from 'mongoose'
import { User } from './models/User.js'
import { Service } from './models/Service.js'

export async function connect(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  await Promise.all([User.init(), Service.init()])
}

export function disconnect() {
  return mongoose.disconnect()
}
