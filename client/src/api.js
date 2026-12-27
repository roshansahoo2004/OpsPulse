let session = new AbortController()
let identity
let writing = false
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('opspulse-session') : null
channel?.addEventListener('message', () => {
  resetSession()
  window.dispatchEvent(new Event('session-expired'))
})

export function resetSession(user, announce = false) {
  identity = user?.email
  writing = false
  if (announce) channel?.postMessage('changed')
  session.abort()
  session = new AbortController()
}

async function request(path, options = {}) {
  const signal = options.signal ? AbortSignal.any([session.signal, options.signal]) : session.signal
  let response
  try {
    response = await fetch('/api/' + path, {
      credentials: 'same-origin', mode: 'same-origin', cache: 'no-store', ...options, signal
    })
  } catch {
    signal.throwIfAborted()
    throw new Error('Could not reach OpsPulse. Please try again.')
  }
  signal.throwIfAborted()
  if (response.status === 401) {
    if (path === 'auth/me') return { user: null }
    if (path !== 'auth/login' && path !== 'auth/register') {
      window.dispatchEvent(new Event('session-expired'))
    }
  }
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  signal.throwIfAborted()
  if (!response.ok) {
    const error = new Error(response.status >= 500 ? 'Server unavailable. Try again.'
      : data?.error || 'Request failed. Please try again.')
    error.status = response.status
    error.code = data?.code
    throw error
  }
  if (!data) throw new Error('Unexpected server response.')
  return data
}

export const currentUser = () => request('auth/me')
export const submit = (path, fields) => write('auth/' + path, 'POST', fields)

async function confirmIdentity(signal) {
  const expected = identity
  const { user } = await request('auth/me', { signal })
  signal.throwIfAborted()
  if (!expected || user?.email !== expected) {
    window.dispatchEvent(new Event('session-expired'))
    throw new DOMException('Session changed', 'AbortError')
  }
}

export async function read(path, filters = {}, signal) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value != null && value !== '') query.set(key, value)
  }
  const active = session.signal
  const result = await request(query.size ? path + '?' + query : path, { signal })
  active.throwIfAborted()
  await confirmIdentity(signal || active)
  return result
}

export async function write(path, method, fields = {}) {
  const { signal } = session
  if (writing) throw new Error('Another change is in progress. Please wait and try again.')
  writing = true
  try {
    const { token } = await request('auth/csrf', { signal })
    // A subsequent cookie change invalidates this signed token before the write.
    const protectedWrite = path !== 'auth/login' && path !== 'auth/register'
    if (protectedWrite) await confirmIdentity(signal)
    const result = await request(path, {
      method, signal,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify(fields)
    })
    if (!path.startsWith('auth/')) window.dispatchEvent(new Event('workspace-updated'))
    return result
  } finally {
    if (!signal.aborted) writing = false
  }
}
