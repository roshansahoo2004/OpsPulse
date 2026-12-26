import { Resolver } from 'node:dns/promises'
import { isIP } from 'node:net'
import { hostname, publicAddress, BlockedTarget, ResolutionError } from '../utils/target.js'

export async function resolveTarget(url, signal, factory = () => new Resolver({ tries: 1 })) {
  signal.throwIfAborted()
  const host = hostname(url)
  if (isIP(host)) return publicAddress(host)
  const resolver = factory()
  const cancel = () => resolver.cancel()
  signal.addEventListener('abort', cancel, { once: true })
  async function answers(method) {
    try {
      return await resolver[method](host + '.')
    } catch (error) {
      if (error.code === 'ENODATA') return []
      throw new ResolutionError()
    }
  }
  try {
    const records = (await Promise.all([answers('resolve4'), answers('resolve6')])).flat()
    signal.throwIfAborted()
    if (!records.length) throw new ResolutionError()
    if (records.length > 32) throw new BlockedTarget()
    return records.map(publicAddress)[0]
  } finally {
    signal.removeEventListener('abort', cancel)
    if (!signal.aborted) cancel()
  }
}
