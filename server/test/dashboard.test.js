import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { open, cleanup } from './database.js'
import { fixture, fields } from './serviceClient.js'
import { Service } from '../src/models/Service.js'
import { Incident } from '../src/models/Incident.js'

before(() => open())
after(cleanup)

const stats = 'dashboard/stats'
const empty = {
  status: 200,
  services: { total:0, online:0, degraded:0, offline:0, unknown:0 },
  incidents: { total:0, active:0, resolved:0, criticalActive:0,
    bySeverity: { low:0, medium:0, high:0, critical:0 },
    byStatus: { open:0, investigating:0, resolved:0 } },
  recentIncidents: [], recentlyCheckedServices: []
}

test('dashboard requires authentication and isolates counts, history and empty lists', async t => {
  const { client } = await fixture(t)
  const a = await client(''), b = await client('')
  assert.equal((await a('GET',stats,undefined,{cookie:''})).status,401)
  const service = (await a('POST','services',fields)).service
  const incident = (await a('POST','incidents',{
    title:'Failure', severity:'critical', serviceId:service._id
  })).incident
  assert.deepEqual(await b('GET',stats),empty)
  assert.equal((await b('GET',stats+'?ownerId='+service.ownerId)).status,400)
  const first = await a('GET',stats)
  assert.equal(first.services.unknown,1)
  assert.equal(first.recentlyCheckedServices.length,0)
  assert.equal(first.incidents.criticalActive,1)
  await a('PATCH','incidents/'+incident._id,{status:'resolved'})
  const second = await a('GET',stats)
  assert.equal(second.incidents.resolved,1)
  assert.equal(second.incidents.criticalActive,0)
  await a('PATCH','incidents/'+incident._id,{status:'open'})
  await a('DELETE','services/'+service._id)
  const third = await a('GET',stats)
  assert.deepEqual(third.services,empty.services)
  assert.equal(third.incidents.active,1)
  assert.equal(third.recentIncidents[0].serviceId,null)
  assert.equal(third.recentIncidents[0].serviceNameSnapshot,fields.name)
  assert.deepEqual(await b('GET',stats),empty)
})

test('dashboard reconciles every bucket and returns at most five deterministic records', async t => {
  const { client } = await fixture(t)
  const a = await client(''), b = await client('')
  const {ownerId} = (await a('POST','services',fields)).service
  const timestamp = new Date('2025-01-01')
  const checked = await Service.insertMany(['online','degraded','offline','online','online','offline'].map(
    (status,i) => ({ownerId, name:'API '+i, url:'https://example.org/', environment:'staging',
      status, lastCheckedAt: i === 0 ? new Date('2026-01-01') : timestamp })))
  const rows = await Incident.insertMany(['low','critical','critical','high','medium','critical'].map(
    (severity,i) => ({ownerId, severity, title:'Issue '+i, serviceNameSnapshot:checked[i].name,
      serviceId:checked[i]._id, status:['open','investigating','resolved'][i%3],
      resolvedAt:i%3===2 ? timestamp : null, createdAt:timestamp})))
  const other = (await b('POST','services',fields)).service
  await Service.updateOne({_id:other._id},{status:'online',lastCheckedAt:new Date()})
  await b('POST','incidents',{serviceId:other._id,title:'Foreign',severity:'critical'})
  const result = await a('GET',stats)
  assert.deepEqual(result.services,{total:7,online:3,degraded:1,offline:2,unknown:1})
  assert.deepEqual(result.incidents,{
    total:6,active:4,resolved:2,criticalActive:1,
    bySeverity:{low:1,medium:1,high:1,critical:3},byStatus:{open:2,investigating:2,resolved:2}
  })
  assert.deepEqual(result.recentIncidents.map(row=>row._id),rows.slice(1).reverse().map(row=>row.id))
  assert.deepEqual(result.recentlyCheckedServices.map(row=>row._id),[0,5,4,3,2].map(i=>checked[i].id))
  assert.ok(result.recentlyCheckedServices.every(row=>!('url' in row) && !('ownerId' in row)))
})
