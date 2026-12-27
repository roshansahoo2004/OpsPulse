import { Service } from '../src/models/Service.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { once, EventEmitter } from 'node:events'
import { promisify } from 'node:util'
import express from 'express'
import { open, cleanup } from './database.js'
import { createApp } from '../src/app.js'
import { navigationTarget, route } from '../../client/src/navigation.js'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const dist = resolve('../client/dist')
const skip = !existsSync(chrome) ? 'Requires Chrome on Windows'
  : !existsSync(resolve(dist, 'index.html')) ? 'Build the client first' : false

test('shell ignores queued Dashboard aliases and obsolete events but handles real destinations', () => {
  const url = hash => new URL(hash, 'http://127.0.0.1/')
  const target = (current, hash, latest = hash) =>
    navigationTarget(route(current), { newURL: url(hash).href }, url(latest))
  assert.equal(target('', '#dashboard'), null)
  assert.equal(target('#dashboard', ''), null)
  assert.equal(target('#dashboard', '#services', '#incidents'), null)
  assert.equal(target('#dashboard', '#services').page, 'Services')
  assert.equal(target('#services', '#dashboard').page, 'Dashboard')
  const id = 'a'.repeat(24)
  assert.equal(target('#services', '#services/' + id).id, id)
  assert.equal(target('#services/' + id, '#services/new').create, true)
  assert.equal(target('#incidents', '#incidents/report/' + id).report, id)
})

test('browser authentication, navigation, services, incidents, dashboard and responsive layouts', { skip }, async t => {
  await open()
  t.after(cleanup)
  const settings = { ttl: 900, secret: randomBytes(32).toString('hex') }
  settings.network = {
    resolver: () => ({ resolve4: async () => ['8.8.8.8'], resolve6: async () => [], cancel() {} }),
    request() {
      const req = new EventEmitter()
      req.destroy = () => {}
      req.end = () => setTimeout(() => req.emit('response', { statusCode: 503, destroy() {} }), 150)
      return req
    }
  }
  const app = createApp(settings)
  app.post('/fixtures', async (req, res) => {
    const { ownerId } = await Service.findOne({ name: 'Payments' })
    await Service.insertMany(Array.from({ length: 10 }, (_, index) => ({
      ownerId, name: index ? 'Worker ' + index : 'W'.repeat(100), url: 'https://example.org/', environment: 'staging'
    })))
    res.sendStatus(204)
  })
  app.use(express.static(dist))
  // Keep the top-level page loading until the iframe completes real navigations.
  let finish
  app.get('/hold', (req, res) => { finish = () => res.end() })
  app.get('/done', (req, res) => {
    finish?.()
    res.end()
  })
  app.get('/check', (req, res) => res.type('html').send(`
    <img src="/hold"><iframe width="1440" height="780" src="/"></iframe>
    <output>waiting</output><script src="/scenario.js"></script>`))
  app.get('/scenario.js', (req, res) => res.sendFile(resolve('test/scenario.js')))
  const server = app.listen(0, '127.0.0.1')
  t.after(() => { server.close(); server.closeAllConnections() })
  await once(server, 'listening')
  settings.origin = 'http://127.0.0.1:' + server.address().port

  const profile = await mkdtemp(resolve('../node_modules/opspulse-browser-'))
  t.after(() => rm(profile, { recursive: true, force: true, maxRetries: 5 }))
  const { stdout } = await promisify(execFile)(chrome, [
    '--headless', '--disable-gpu', '--no-first-run', '--disable-background-networking',
    '--user-data-dir=' + profile, '--dump-dom', settings.origin + '/check'
  ], { timeout: 60000, windowsHide: true })
  assert.ok(stdout.includes('<output>passed</output>'), stdout.match(/<output>.*?<\/output>/)?.[0])
})
