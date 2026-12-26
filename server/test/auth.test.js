import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { createApp } from '../src/app.js'
import { config } from '../src/config.js'
import { cookieOptions } from '../src/middleware/auth.js'
import { User } from '../src/models/User.js'
import { disconnect } from '../src/db.js'
import { open, cleanup, testUri } from './database.js'

const origin = 'http://127.0.0.1:5173'
const options = { secret: randomBytes(32).toString('hex'), ttl: 900, origin }
const account = { email: '  Ops@Example.com ', password: 'some long test password' }
let server, base

before(async () => {
  await open()
  server = createApp(options).listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port + '/api/'
})

after(async () => {
  server?.close()
  await cleanup()
})

function browser() {
  const jar = {}
  async function request(path, body, headers = {}) {
    const response = await fetch(base + 'auth/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        origin, 'content-type': 'application/json',
        cookie: Object.entries(jar).map(([k,v]) => k + '=' + v).join('; '),
        'x-csrf-token': jar.csrf || '',
        ...headers
      },
      body: typeof body === 'string' ? body : JSON.stringify(body)
    })
    const cookies = response.headers.getSetCookie()
    for (const cookie of cookies) {
      const [key, value] = cookie.split(';')[0].split('=')
      if (value) jar[key] = value
      else delete jar[key]
    }
    return { status: response.status, body: await response.json(), cookies }
  }
  return { jar, request }
}

test('rejects remote, development and other test databases before connecting', () => {
  for (const uri of [testUri.replace('127.0.0.1','example.org'), testUri + '2',
    'mongodb://127.0.0.1:27017/opspulse_dev']) {
    assert.throws(() => open(uri), /Unowned/)
  }
})

test('health and security headers', async () => {
  const res = await fetch(base + 'health')
  assert.deepEqual(await res.json(), { status: 'ok' })
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(res.headers.has('x-powered-by'), false)
})

test('production needs an explicit database, HTTPS and secure cookies', () => {
  const env = { NODE_ENV: 'production', CLIENT_ORIGIN: 'https://example.org', JWT_SECRET: options.secret }
  for (const MONGO_URI of ['', 'mongodb://127.0.0.1:27017/opspulse_dev', testUri]) {
    assert.throws(() => config(false, { ...env, MONGO_URI }), /MongoDB/)
  }
  env.MONGO_URI = 'mongodb+srv://example.org/opspulse'
  assert.throws(() => config(false, { ...env, CLIENT_ORIGIN: origin }), /origin/)
  const settings = config(false, env)
  assert.deepEqual(cookieOptions(settings), {
    secure: true, httpOnly: true, sameSite: 'lax', path: '/'
  })
  const trust = createApp(settings).get('trust proxy fn')
  assert.ok(trust('127.0.0.1') && !trust('192.0.2.1'))
})

test('origin and signed double submit are required before registration and login', async () => {
  const a = browser(), b = browser()
  await a.request('csrf')
  await b.request('csrf')
  for (const path of ['register','login']) {
    for (const headers of [{ origin: '' }, { origin: 'https://example.org' }, { 'x-csrf-token': '' }]) {
      assert.equal((await a.request(path, account, headers)).status, 403)
    }
    const saved = a.jar.csrf
    for (const token of [saved + 'x', b.jar.csrf]) {
      a.jar.csrf = token
      assert.equal((await a.request(path, account)).status, 403)
    }
    a.jar.csrf = saved
  }
})

test('bad JSON, oversized input and invalid fields fail safely', async () => {
  const a = browser()
  await a.request('csrf')
  assert.equal((await a.request('register', '{')).status, 400)
  assert.equal((await a.request('register', { data: 'x'.repeat(9000) })).status, 413)
  for (const fields of [{email: {$ne:null}}, {email:'invalid'}, {email:'x'.repeat(250)+'@abc.org'},
    {password:[]}, {password:'short'}, {password:'x'.repeat(129)}]) {
    assert.equal((await a.request('register', {...account,...fields})).status, 400)
  }
})

test('normalized unique registration, safe cookies, salted hashes and persistence', async () => {
  const a = browser()
  await a.request('csrf')
  const old = a.jar.csrf
  const res = await a.request('register', account)
  assert.equal(res.status, 201)
  assert.deepEqual(res.body, { user: { email: 'ops@example.com' } })
  assert.notEqual(old, a.jar.csrf)
  assert.match(res.cookies.find(c => c.startsWith('session=')), /HttpOnly.*SameSite=Lax/i)
  assert.equal((await a.request('register', {...account,email:'ops@example.com'})).status,409)
  const another = {...account,email:'another@example.com'}
  const race = await Promise.all([a.request('register', another),a.request('register',another)])
  assert.deepEqual(race.map(r => r.status).sort(), [201,409])
  await disconnect()
  await open()
  assert.equal((await User.findOne()).passwordHash, undefined)
  const users = await User.find().select('+passwordHash')
  assert.equal(users.length,2)
  assert.notEqual(users[0].passwordHash, users[1].passwordHash)
  for (const user of users) {
    assert.ok(user.passwordHash && !user.passwordHash.includes(account.password))
  }
  assert.equal((await a.request('me')).body.user.email, another.email)
})

test('login, restoration, invalid sessions, logout and replay across devices', async () => {
  const a = browser(), b = browser()
  await a.request('csrf')
  await b.request('csrf')
  assert.equal((await a.request('me')).status,401)
  const wrong = await a.request('login', {...account,password:'wrong password'})
  assert.equal(wrong.status,401)
  assert.deepEqual((await a.request('login',{...account,email:'unknown@example.com'})).body,wrong.body)
  const anonymous = a.jar.csrf
  assert.equal((await a.request('login',account)).status,200)
  assert.equal((await b.request('login',account)).status,200)
  const session = a.jar.session
  const { sub, version, exp, iat } = jwt.verify(session, options.secret)
  assert.equal(exp - iat, options.ttl)
  for (const invalid of ['junk', session+'x',jwt.sign({sub,version},options.secret,{expiresIn:-1}),
    jwt.sign({sub,version},options.secret,{algorithm:'HS384',expiresIn:60})]) {
    a.jar.session = invalid
    assert.equal((await a.request('me')).status,401)
  }
  a.jar.session = session
  assert.equal((await a.request('me')).body.user.email,'ops@example.com')
  const token = a.jar.csrf
  for (const bad of [anonymous,b.jar.csrf]) {
    a.jar.csrf = bad
    assert.equal((await a.request('logout',{})).status,403)
  }
  a.jar.csrf = token
  assert.equal((await a.request('logout',{})).status,200)
  assert.equal(a.jar.session,undefined)
  assert.ok(a.jar.csrf && a.jar.csrf !== token)
  a.jar.session = session
  assert.equal((await a.request('me')).status,401)
  assert.equal((await b.request('me')).status,401)
})

test('limits repeated attempts', async () => {
  const a = browser()
  await a.request('csrf')
  let status
  for (let n=0; n<31 && status !== 429; n++) status = (await a.request('login',{})).status
  assert.equal(status,429)
})
