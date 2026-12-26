import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { Incident } from '../src/models/Incident.js'
import { transition } from '../src/services/incidentLifecycle.js'
import { parseFields } from '../src/middleware/incidentValidation.js'
import { open, cleanup } from './database.js'

before(() => open())
after(cleanup)

const fields = { title: 'Outage', severity: 'critical' }
const id = 'b'.repeat(24)

test('incident defaults, snapshot and server-managed fields', async () => {
  const record = new Incident({ ...fields, ownerId:id, serviceId:id, serviceNameSnapshot:'Billing' })
  await record.validate()
  assert.deepEqual([record.status,record.resolvedAt,record.resolutionNotes],['open',null,''])
  for (const key of ['ownerId','serviceNameSnapshot','resolvedAt','createdAt','updatedAt','__v','status']) {
    assert.throws(() => parseFields({...fields,serviceId:id,[key]:id},true),{status:400})
  }
  assert.throws(() => parseFields({serviceId:id},false),{status:400})
})

test('resolution is idempotent, reopening clears the timestamp and keeps notes', () => {
  const changes = transition('investigating',{status:'resolved',resolutionNotes:'Fixed'})
  assert.ok(changes.resolvedAt instanceof Date)
  const again = transition('resolved',{status:'resolved',title:'Edited'})
  assert.ok(!Object.hasOwn(again,'resolvedAt'))
  assert.deepEqual(transition('resolved',{status:'open'}),{status:'open',resolvedAt:null})
  assert.throws(() => transition('resolved',{status:'investigating'}),{status:409})
  assert.throws(() => transition('open',{resolutionNotes:'x'}),{status:400})
  assert.deepEqual(transition('investigating',{status:'open'}),{status:'open'})
})

import { fixture, fields as serviceFields } from './serviceClient.js'
import { Service } from '../src/models/Service.js'
import { repairLinks } from '../src/services/incidentLinks.js'

async function setup(t) {
  const { client } = await fixture(t)
  const a = await client('')
  const service = (await a('POST','services',serviceFields)).service
  const body = { ...fields, serviceId: service._id, description:'gateway timeout' }
  return { a, client, body, servicePath:'services/'+service._id }
}

test('incident CRUD, ownership, CSRF and invalid associations', async t => {
  const { a, client, body } = await setup(t)
  const b = await client('')
  assert.equal((await a('GET','incidents',undefined,{cookie:''})).status,401)
  assert.equal((await b('POST','incidents',body)).status,404)
  assert.equal((await a('POST','incidents',{...body,serviceId:id})).status,404)
  assert.equal((await a('POST','incidents',body,{'x-csrf-token':''})).status,403)
  const result = await a('POST','incidents',body)
  assert.equal(result.status,201)
  const path = 'incidents/'+result.incident._id
  assert.equal((await b('GET','incidents')).total,0)
  for (const method of ['GET','PATCH','DELETE']) {
    const edit = method === 'PATCH' ? {title:'Edited'} : undefined
    assert.equal((await b(method,path,edit)).status,404)
    if (method !== 'GET') assert.equal((await a(method,path,edit,{origin:''})).status,403)
  }
  assert.equal((await a('GET',path)).incident.title,fields.title)
  for (const edit of [{},{title:''},{status:'closed'},{severity:'urgent'},{ownerId:id},
    {serviceId:id},{resolvedAt:null},{title:{$ne:''}},{description:['invalid']},{'x.y':'z'}]) {
    assert.equal((await a('PATCH',path,edit)).status,400)
  }
  assert.equal((await a('DELETE',path)).status,204)
  assert.equal((await a('GET',path)).status,404)
})

test('incident search, escaped literals, combined filters, bounded and deterministic pages', async t => {
  const { a, body } = await setup(t)
  for (const title of ['First.*','Second']) await a('POST','incidents',{...body,title})
  for (const [q,count] of [['.*',1],['second',1],['gateway',2],['API',2]]) {
    const list = await a('GET','incidents?status=open&severity=critical&serviceId='+body.serviceId+'&q='+q)
    assert.equal(list.total,count)
  }
  assert.equal((await a('GET','incidents?severity=low')).total,0)
  const pages = await Promise.all([1,2].map(page => a('GET','incidents?limit=1&page='+page)))
  assert.deepEqual(pages.map(page=>page.items[0].title),['Second','First.*'])
  for (const suffix of ['/bad','?q=x&q=y','?q='+ 'x'.repeat(101),'?limit=51','?page=0','?page=1001',
    '?status=bad','?serviceId=x','?severity[$gt]=x']) assert.equal((await a('GET','incidents'+suffix)).status,400)
})

test('incident transitions, original snapshot after rename, deletion and reopening', async t => {
  const { a, body, servicePath } = await setup(t)
  const path = 'incidents/'+(await a('POST','incidents',body)).incident._id
  const patch = data => a('PATCH',path,data)
  await a('PATCH',servicePath,{name:'Renamed'})
  assert.equal((await patch({status:'investigating'})).incident.serviceNameSnapshot,'API')
  const resolved = (await patch({status:'resolved',resolutionNotes:'Restored'})).incident
  assert.ok(resolved.resolvedAt)
  assert.equal((await patch({status:'resolved'})).incident.resolvedAt,resolved.resolvedAt)
  assert.equal((await patch({status:'investigating'})).code,'INVALID_TRANSITION')
  assert.equal((await a('DELETE',servicePath)).status,204)
  assert.equal((await a('POST','incidents',body)).status,404)
  const historical = (await a('GET','incidents?q=API')).items[0]
  assert.equal(historical.serviceId,null)
  assert.equal(historical.serviceNameSnapshot,'API')
  const reopened = (await patch({status:'open'})).incident
  assert.equal(reopened.resolvedAt,null)
  assert.equal(reopened.resolutionNotes,'Restored')
})

test('incident creation and deletion cannot interleave in either order', {timeout:10000}, async t => {
  const { a, body, servicePath } = await setup(t)
  const create = () => a('POST','incidents',body)
  const remove = () => a('DELETE',servicePath)
  for (const [model,method,first,other,status] of [
    [Incident,'create',create,remove,201], [Service,'findOneAndDelete',remove,create,204]
  ]) {
    const entered = Promise.withResolvers(), resume = Promise.withResolvers()
    const original = model[method]
    const hook = t.mock.method(model,method,async function(...args) {
      entered.resolve()
      await resume.promise
      return original.apply(this,args)
    })
    const waiting = first()
    await entered.promise
    try { assert.equal((await other()).status,409) } finally { resume.resolve() }
    assert.equal((await waiting).status,status)
    hook.mock.restore()
  }
  assert.equal(await Incident.countDocuments({serviceId:body.serviceId}),0)
})

test('orphan recovery masks interrupted deletion and repairs only missing links', async t => {
  const { a, body } = await setup(t)
  const created = (await a('POST','incidents',body)).incident
  await Service.deleteOne({_id:body.serviceId})
  assert.equal((await a('GET','incidents/'+created._id)).incident.serviceId,null)
  await repairLinks()
  await repairLinks()
  assert.equal((await Incident.findById(created._id)).serviceId,null)
})

test('concurrent incident edit rejects a stale transition', async t => {
  const { a, body } = await setup(t)
  const item = (await a('POST','incidents',body)).incident
  const original = Incident.findOneAndUpdate
  t.mock.method(Incident,'findOneAndUpdate',async function(...args) {
    await Incident.updateOne({_id:item._id},{$set:{title:'Concurrent'},$inc:{__v:1}})
    return original.apply(this,args)
  })
  const result = await a('PATCH','incidents/'+item._id,{status:'resolved'})
  assert.equal(result.status,409)
  assert.equal(result.code,'STALE')
  const saved = await Incident.findById(item._id)
  assert.equal(saved.title,'Concurrent')
  assert.equal(saved.resolvedAt,null)
})

test('partial deletion hides stale service filters and retry detaches history', async t => {
  const { a, body, servicePath } = await setup(t)
  const record = (await a('POST','incidents',body)).incident
  const fail = t.mock.method(Incident,'updateMany',async () => { throw Error('interrupted') })
  assert.equal((await a('DELETE',servicePath)).status,500)
  fail.mock.restore()
  assert.equal((await a('GET','incidents?serviceId='+body.serviceId)).total,0)
  assert.equal((await a('GET','incidents')).items[0].serviceId,null)
  assert.equal((await a('DELETE',servicePath)).status,204)
  assert.equal((await a('DELETE',servicePath)).status,404)
  const saved = await Incident.findById(record._id)
  assert.equal(saved.serviceId,null)
  assert.equal(saved.serviceNameSnapshot,'API')
})

test('incident owner quota releases locks after refusal and throttles writes', async t => {
  const { a, body } = await setup(t)
  const count = t.mock.method(Incident,'countDocuments',() => ({
    limit() { return this }, setOptions() { return 50000 }
  }))
  assert.equal((await a('POST','incidents',body)).code,'INCIDENT_LIMIT')
  count.mock.restore()
  assert.equal((await a('POST','incidents',body)).status,201)
  for (let i=0; i<58; i++) assert.equal((await a('POST','incidents',{})).status,400)
  assert.equal((await a('POST','incidents',body)).status,429)
})
