import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { checkHealth } from '../src/services/healthCheck.js'
import { BlockedTarget } from '../src/utils/target.js'

const url = 'https://example.org/check?type=ready'

function simulated(statusCode = 200, elapsed = 20) {
  let now = 0
  const calls = []
  const dns = []
  const response = { statusCode, headers: { location: 'https://example.net' },
    destroy() { this.closed = true },
    on() { throw Error('must not consume bodies') }
  }
  const network = {
    now: () => now,
    resolver: () => ({
      async resolve4(host) { dns.push(host); return dns.length === 1 ? ['8.8.8.8'] : ['127.0.0.1'] },
      async resolve6() { return ['2606:4700:4700::1111'] }, cancel() {}
    }),
    request(options) {
      calls.push(options)
      const req = new EventEmitter()
      req.destroy = () => { req.closed = true }
      req.end = () => {
        now = elapsed
        if (statusCode instanceof Error) req.emit('error',statusCode)
        else req.emit('response',response)
      }
      return req
    }
  }
  return { network, calls, dns, response }
}

test('pin one connection after DNS, keep original Host and TLS identity, stop at headers', async () => {
  const {network,calls,dns,response} = simulated()
  const result = await checkHealth(url,network)
  assert.equal(result.status,'online')
  assert.deepEqual(dns,['example.org.'])
  assert.equal(calls.length,1)
  const options = calls[0]
  assert.equal(options.hostname,'8.8.8.8')
  assert.equal(options.servername,'example.org')
  assert.equal(options.rejectUnauthorized,true)
  assert.ok(options.checkServerIdentity('8.8.8.8',{subjectaltname:'DNS:wrong.org'}) instanceof Error)
  assert.equal(options.checkServerIdentity('8.8.8.8',{subjectaltname:'DNS:example.org'}),undefined)
  assert.deepEqual(options.headers,{Host:'example.org',Connection:'close'})
  assert.equal(options.path,'/check?type=ready')
  assert.equal(options.agent,false)
  assert.equal(options.maxHeaderSize,16384)
  assert.ok(response.closed)
})

test('classification boundaries, errors, oversized headers and redirects without retry', async () => {
  for (const [code,elapsed,expected] of [[204,1999,'online'],[200,2000,'degraded'],[299,4999,'degraded'],
    [200,5000,'offline'],[302,50,'offline'],[404,40,'offline'],[503,60,'offline'],
    [Error('HPE_HEADER_OVERFLOW'),100,'offline'],[Error('TLS'),20,'offline']]) {
    const {network,calls} = simulated(code,elapsed)
    const result = await checkHealth(url,network)
    assert.equal(result.status,expected)
    assert.equal(result.responseTimeMs,elapsed)
    assert.ok(result.lastCheckedAt instanceof Date)
    assert.equal(calls.length,1)
  }
})

test('no connection on unsafe, empty or failed DNS', async () => {
  const {network,calls} = simulated()
  network.resolver = () => ({resolve4:async () => ['8.8.8.8'],resolve6:async () => ['::ffff:127.0.0.1'],cancel(){}})
  await assert.rejects(checkHealth(url,network),BlockedTarget)
  network.resolver = () => ({resolve4:async () => [],resolve6:async () => [],cancel(){}})
  assert.equal((await checkHealth(url,network)).status,'offline')
  network.resolver = () => ({resolve4:async () => ['8.8.8.8'],resolve6:async () => {throw Error('DNS')},cancel(){}})
  assert.equal((await checkHealth(url,network)).status,'offline')
  assert.equal(calls.length,0)
})

test('one deadline cancels stalled DNS and prevents late requests', async t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const {network,calls} = simulated()
  let cancelled = false
  const pending = Promise.withResolvers()
  network.resolver = () => ({
    resolve4: () => pending.promise, resolve6:async () => [], cancel() { cancelled = true }
  })
  const result = checkHealth(url,network)
  t.mock.timers.tick(5000)
  assert.equal((await result).status,'offline')
  assert.ok(cancelled)
  pending.resolve(['8.8.8.8'])
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls.length,0)
})

test('DNS time counts against connection, TLS and header timeout', async t => {
  t.mock.timers.enable({apis:['setTimeout']})
  const {network} = simulated()
  const started = Promise.withResolvers()
  const pending = Promise.withResolvers()
  network.resolver = () => ({resolve4:()=>pending.promise, resolve6:async()=>[],cancel(){}})
  let closed = false
  network.request = () => Object.assign(new EventEmitter(), {
    end() { started.resolve() }, destroy() { closed = true }
  })
  const result = checkHealth(url,network)
  t.mock.timers.tick(4200)
  pending.resolve(['8.8.8.8'])
  await started.promise
  t.mock.timers.tick(799)
  assert.equal(closed,false)
  t.mock.timers.tick(1)
  assert.equal((await result).status,'offline')
  assert.ok(closed)
})
