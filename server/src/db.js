import mongoose from 'mongoose'
import { User } from './models/User.js'

export async function connect(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  await User.init()
}

export function disconnect() {
  return mongoose.disconnect()
}
