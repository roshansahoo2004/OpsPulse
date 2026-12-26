import http from 'node:http'
import https from 'node:https'
import { isIP } from 'node:net'
import { checkServerIdentity } from 'node:tls'
import { parseTarget, hostname, ResolutionError } from '../utils/target.js'
import { resolveTarget } from './resolveTarget.js'

const deadlineMs = 5000

function requestHeaders(url, address, signal, request) {
  const secure = url.protocol === 'https:'
  const host = hostname(url)
  const send = request ?? (secure ? https.request : http.request)
  // A numeric destination prevents a second lookup. Keep the original
  // authority for HTTP routing, SNI and certificate identity checks.
  const options = {
    protocol: url.protocol, hostname: address, port: secure ? 443 : 80,
    method: 'GET', path: url.pathname + url.search,
    headers: { Host: url.host, Connection: 'close' },
    agent: false, maxHeaderSize: 16 * 1024,
    ...(secure && {
      servername: isIP(host) ? '' : host,
      rejectUnauthorized: true,
      checkServerIdentity: (_, certificate) => checkServerIdentity(host, certificate)
    })
  }
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const req = send(options)
    const abort = () => {
      req.destroy()
      reject(signal.reason)
    }
    signal.addEventListener('abort', abort, { once: true })
    const finish = code => {
      signal.removeEventListener('abort', abort)
      resolve(code)
    }
    req.once('response', response => {
      response.destroy()
      finish(response.statusCode)
    })
    req.once('upgrade', (_, socket) => {
      socket.destroy()
      finish(null)
    })
    req.on('error', () => finish(null))
    req.once('close', () => finish(null))
    req.end()
  })
}

export async function checkHealth(value, network = {}, clientSignal) {
  const now = network.now ?? (() => performance.now())
  const start = now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), deadlineMs)
  const signal = clientSignal ? AbortSignal.any([controller.signal, clientSignal]) : controller.signal
  const elapsed = () => now() - start
  const stopped = new Promise(resolve => {
    signal.addEventListener('abort', () => resolve(null), { once: true })
  })
  async function probe() {
    const url = parseTarget(value)
    const address = await resolveTarget(url, signal, network.resolver)
    signal.throwIfAborted()
    if (elapsed() >= deadlineMs) return null
    return requestHeaders(url, address, signal, network.request)
  }
  try {
    let code
    try {
      code = await Promise.race([probe(), stopped])
    } catch (error) {
      if (!(error instanceof ResolutionError) && !signal.aborted) throw error
    }
    clientSignal?.throwIfAborted()
    const ms = elapsed()
    let status = 'offline'
    if (!signal.aborted && ms < deadlineMs && code >= 200 && code < 300) {
      status = ms < 2000 ? 'online' : 'degraded'
    }
    return { status, responseTimeMs: Math.round(ms), lastCheckedAt: new Date() }
  } finally {
    clearTimeout(timer)
  }
}
