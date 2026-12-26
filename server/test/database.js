import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { connect, disconnect } from '../src/db.js'

const name = 'opspulse_test_' + randomUUID().replaceAll('-', '')
export const testUri = 'mongodb://127.0.0.1:27017/' + name

export function open(uri = testUri) {
  if (uri !== testUri) throw Error('Unowned database')
  return connect(uri)
}

export async function cleanup() {
  try {
    const db = mongoose.connection
    if (db.host !== '127.0.0.1' || db.port !== 27017 || db.name !== name) {
      throw Error('Unowned database')
    }
    await db.dropDatabase()
  } finally {
    await disconnect()
  }
}
