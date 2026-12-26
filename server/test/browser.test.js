import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { once } from 'node:events'
import { promisify } from 'node:util'
import express from 'express'
import { open, cleanup } from './database.js'
import { createApp } from '../src/app.js'

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const dist = resolve('../client/dist')
const skip = !existsSync(chrome) ? 'Requires Chrome on Windows'
  : !existsSync(resolve(dist, 'index.html')) ? 'Build the client first' : false

test('browser registration, refresh, logout and anonymous refresh', { skip }, async t => {
  await open()
  t.after(cleanup)
  const settings = { ttl: 900, secret: randomBytes(32).toString('hex') }
  const app = createApp(settings)
  app.use(express.static(dist))
  // Keep the top-level page loading until the iframe completes real navigations.
  let finish
  app.get('/hold', (req, res) => { finish = () => res.end() })
  app.get('/done', (req, res) => {
    finish?.()
    res.end()
  })
  app.get('/check', (req, res) => res.type('html').send(`
    <img src="/hold"><iframe src="/"></iframe>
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
  ], { timeout: 25000, windowsHide: true })
  assert.ok(stdout.includes('<output>passed</output>'), stdout.match(/<output>.*?<\/output>/)?.[0])
})
