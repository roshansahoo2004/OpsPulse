async function request(path, options = {}) {
  const response = await fetch('/api/auth/' + path, { credentials: 'same-origin', ...options })
  if (path === 'me' && response.status === 401) return { user: null }
  const data = await response.json()
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed.')
    error.status = response.status
    throw error
  }
  return data
}

export const currentUser = () => request('me')

export async function submit(path, fields = {}) {
  const { token } = await request('csrf')
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
    body: JSON.stringify(fields)
  })
}
