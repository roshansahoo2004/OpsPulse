import test, { before, after } from 'node:test'
import { EventEmitter } from 'node:events'
import { capacity } from '../src/middleware/checkLimits.js'
import assert from 'node:assert/strict'
import { Service } from '../src/models/Service.js'

import { open, cleanup } from './database.js'
import { fixture, fields } from './serviceClient.js'

before(() => open())
after(cleanup)

test('service model defaults and constraints', async () => {
  const item = new Service({ ownerId: 'a'.repeat(24), name: ' API ', url: 'https://example.org/', environment: 'staging' })
  await item.validate()
  assert.equal(item.name, 'API')
  assert.deepEqual([item.status,item.responseTimeMs,item.lastCheckedAt], ['unknown',null,null])
  item.environment = 'other'
  item.url = 'http://localhost/'
  await assert.rejects(item.validate(), error => {
    assert.deepEqual(Object.keys(error.errors).sort(), ['environment','url'])
    return true
  })
})

test('owner CRUD, foreign records hidden, authentication and CSRF', async t => {
  const {client, lookups} = await fixture(t)
  const a = await client(), b = await client()
  assert.equal((await a('GET','',undefined,{cookie:''})).status,401)
  assert.equal((await a('POST','',fields,{'x-csrf-token':''})).status,403)
  const created = await a('POST','',fields)
  assert.equal(created.status,201)
  const path = '/' + created.service._id
  assert.equal(created.service.urlRevision,undefined)
  assert.equal((await a('GET',path)).service.url, fields.url+'/')
  assert.equal((await b('GET')).total,0)
  for (const method of ['GET','PATCH','DELETE']) {
    const body = method === 'PATCH' ? {url:'https://example.net'} : undefined
    assert.equal((await b(method,path,body)).status,404)
    if (method !== 'GET') assert.equal((await a(method,path,body,{origin:''})).status,403)
  }
  assert.equal(lookups(),1)
  await Service.updateOne({_id:created.service._id}, {status:'online',responseTimeMs:12,lastCheckedAt:new Date()})
  assert.equal((await a('PATCH',path,{name:'B'})).service.status,'online')
  const updated = (await a('PATCH',path,{url:'https://example.net'})).service
  assert.deepEqual([updated.status,updated.responseTimeMs,updated.lastCheckedAt],['unknown',null,null])
  assert.equal((await a('DELETE',path)).status,204)
  assert.equal((await a('GET',path)).status,404)
})

test('reject malformed IDs, operators, mass assignment and bounded queries', async t => {
  const {client,lookups} = await fixture(t)
  const a = await client()
  for (const bad of [{ownerId:'a'.repeat(24)},{status:'online'},{urlRevision:2},{name:{$gt:''}},
    {name:' '},{name:['x']},{environment:'unknown'},{description:'x'.repeat(2001)},{'x.y':true}]) {
    assert.equal((await a('POST','',{...fields,...bad})).status,400)
  }
  assert.equal((await a('POST','',{...fields,url:'http://127.0.0.1'})).status,422)
  for (const path of ['/abc','?q='+ 'x'.repeat(101),'?limit=51','?limit=0','?page=1001','?page=-1',
    '?status=x','?environment=x','?q=x&q=y','?q[$ne]=a']) assert.equal((await a('GET',path)).status,400)
  assert.equal(lookups(),0)
})

test('literal search with combined filters and stable pages', async t => {
  const a = await (await fixture(t)).client()
  for (const name of ['a.*','another','also']) await a('POST','',{...fields,name})
  const list = await a('GET','?q=.*&environment=production&status=unknown')
  assert.equal(list.total,1)
  assert.equal(list.items[0].name,'a.*')
  assert.equal((await a('GET','?q=EXAMPLE')).total,3)
  assert.equal((await a('GET','?environment=development')).total,0)
  const first = await a('GET','?limit=1')
  const second = await a('GET','?limit=1&page=2')
  assert.equal(first.items.length,1)
  assert.notEqual(first.items[0]._id,second.items[0]._id)
})

function transport() {
  const sent = []
  const network = {
    request(options) {
      const request = new EventEmitter()
      request.destroy = () => {}
      request.end = () => {
        sent.push(options)
        network.respond(request)
      }
      return request
    },
    respond(request) { request.emit('response',{statusCode:204, destroy(){}}) }
  }
  return {network,sent}
}

test('check stored URL only, enforce owner, CSRF, no data leaks and owner rate limit', async t => {
  const {network,sent} = transport()
  const {client,lookups} = await fixture(t,network)
  const a = await client(), b = await client()
  const item = (await a('POST','',fields)).service
  const path = '/' + item._id + '/check'
  assert.equal((await a('POST',path,{}, {cookie:''})).status,401)
  assert.equal((await b('POST',path)).status,404)
  assert.equal((await a('POST',path,{}, {'x-csrf-token':''})).status,403)
  assert.equal((await a('POST',path,{}, {origin:'https://invalid.example'})).status,403)
  assert.equal((await a('POST',path,{url:'https://example.net'})).status,400)
  assert.equal((await a('POST','/invalid/check')).status,400)
  assert.equal(lookups(),1)
  assert.equal(sent.length,0)
  const result = await a('POST',path)
  assert.equal(result.service.status,'online')
  assert.ok(result.service.lastCheckedAt && result.service.responseTimeMs >= 0)
  assert.equal((await a('GET','?status=online')).total,1)
  for (let i=1; i<10; i++) assert.equal((await a('POST',path,{})).status,200)
  assert.equal((await a('POST',path)).status,429)
  assert.equal(sent.length,10)
  const other = (await b('POST','',fields)).service
  assert.equal((await b('POST','/'+other._id+'/check')).status,200)
})

test('reject overlap and discard late writes after A-B-A or deletion', async t => {
  const {network,sent} = transport()
  let pending = Promise.withResolvers()
  network.respond = req => pending.resolve(req)
  const a = await (await fixture(t,network)).client()
  const path = '/' + (await a('POST','',fields)).service._id
  const check = () => a('POST',path+'/check')
  const first = check()
  const req = await pending.promise
  assert.equal((await check()).status,429)
  assert.equal(sent.length,1)
  for (const url of ['https://example.net',fields.url]) {
    assert.equal((await a('PATCH',path,{url})).status,200)
  }
  req.emit('response',{statusCode:200,destroy(){}})
  assert.equal((await first).status,409)
  assert.equal((await a('GET',path)).service.status,'unknown')
  pending = Promise.withResolvers()
  const second = check()
  const next = await pending.promise
  assert.equal((await a('DELETE',path)).status,204)
  next.emit('error',Error('private network details'))
  assert.equal((await second).status,409)
  assert.equal((await a('GET',path)).status,404)
})

test('revalidate on every check, preserve observation on policy refusal, release after failures', async t => {
  const {network,sent} = transport()
  let address = '8.8.8.8'
  network.resolver = () => ({resolve4:async()=>[address], resolve6:async()=>[], cancel(){}})
  const a = await (await fixture(t,network)).client()
  const path = '/' + (await a('POST','',fields)).service._id
  const check = () => a('POST',path+'/check')
  const previous = (await check()).service
  address = '10.0.0.1'
  const blocked = await check()
  assert.equal(blocked.status,422)
  assert.ok(!JSON.stringify(blocked).includes(address))
  assert.equal(sent.length,1)
  assert.deepEqual((await a('GET',path)).service,previous)
  address = '8.8.8.8'
  assert.equal((await check()).service.status,'online')
})

test('capacity rejects excess per owner and globally, always releases on throw or timeout', async () => {
  const run = capacity()
  const pending = Promise.withResolvers()
  const requests = []
  for (let i=0; i<8; i++) {
    if (i === 2) await assert.rejects(run('0','other',()=>{}), {status:429})
    requests.push(run(String(i >> 1),String(i),()=>pending.promise))
  }
  await assert.rejects(run('new','other',()=>{}), {status:429})
  pending.resolve()
  await Promise.all(requests)
  for (const error of [Error('failed'), new DOMException('timeout','TimeoutError')]) {
    await assert.rejects(run('0','0',async()=>{throw error}))
    assert.equal(await run('0','0',()=>42),42)
  }
})

test('disconnect during URL validation cancels DNS and frees both owner slots', {timeout:10000}, async t => {
  const waiting = Promise.withResolvers()
  const cancelled = Promise.withResolvers()
  let calls = 0, aborted = 0
  const {client} = await fixture(t, {
    resolver() {
      const pending = Promise.withResolvers()
      return {
        resolve4() {
          if (++calls === 2) waiting.resolve()
          return calls > 2 ? ['8.8.8.8'] : pending.promise
        },
        resolve6:async()=>[],
        cancel() {
          pending.resolve([])
          if (++aborted === 2) cancelled.resolve()
        }
      }
    }
  })
  const a = await client()
  const controller = new AbortController()
  const save = () => a('POST','',fields,{},controller.signal)
  const results = Promise.allSettled([save(),save()])
  await waiting.promise
  controller.abort()
  await cancelled.promise
  assert.ok((await results).every(result => result.status === 'rejected'))
  assert.equal((await a('POST','',fields)).status,201)
  assert.equal((await a('GET')).total,1)
})

test('persistence timeout bounded at driver and check capacity restored', async t => {
  const {network} = transport()
  const a = await (await fixture(t,network)).client()
  const path = '/' + (await a('POST','',fields)).service._id + '/check'
  let timeout
  const write = t.mock.method(Service.collection,'findOneAndUpdate',async (filter, update, options) => {
    timeout = options.timeoutMS
    throw Error('private DB timeout information')
  })
  const failure = await a('POST',path)
  assert.equal(timeout,2000)
  assert.equal(failure.status,500)
  assert.equal(failure.error,'Unable to process the request.')
  write.mock.restore()
  assert.equal((await a('POST',path)).status,200)
})

test('owner list throttle is separate from other accounts', async t => {
  const {client} = await fixture(t)
  const a = await client(), b = await client()
  for (let i=0; i<60; i++) assert.equal((await a('GET','?q=abc')).status,200)
  assert.equal((await a('GET')).status,429)
  assert.equal((await b('GET')).status,200)
})
