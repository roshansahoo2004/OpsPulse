import mongoose from 'mongoose'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }
const schema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  version: { type: Number, default: 0 }
})
export const User = mongoose.model('User', schema)

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = await derive(password, salt, 64, cost)
  return salt + ':' + hash.toString('hex')
}

export async function matches(password, stored) {
  const [salt, hash] = stored?.split(':') || ['unused']
  const actual = await derive(password, salt, 64, cost)
  return Boolean(hash) && timingSafeEqual(actual, Buffer.from(hash, 'hex'))
}
