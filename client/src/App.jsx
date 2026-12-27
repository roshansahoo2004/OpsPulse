import Shell from './components/Shell.jsx'
import { useEffect, useRef, useState } from 'react'
import { currentUser, resetSession, submit } from './api.js'
import Auth from './pages/Auth.jsx'

export default function App() {
  const [user, setUser] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [restore, setRestore] = useState('loading')
  const pending = useRef(false)

  useEffect(() => {
    function expire() {
      resetSession()
      setRestore('ready')
      setUser(null)
      setError('Session expired. Sign in again.')
    }
    window.addEventListener('session-expired', expire)
    return () => window.removeEventListener('session-expired', expire)
  }, [])

  useEffect(() => {
    if (restore !== 'loading') return
    let active = true
    currentUser().then(data => {
      if (!active) return
      resetSession(data.user)
      setUser(data.user)
      setRestore('ready')
    }, () => active && setRestore('failed'))
    return () => { active = false }
  }, [restore])

  async function handleSubmit(event, register) {
    event.preventDefault()
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const path = user ? 'logout' : register ? 'register' : 'login'
      const data = await submit(path, user ? {} : Object.fromEntries(new FormData(event.currentTarget)))
      resetSession(data?.user, true)
      setUser(data?.user ?? null)
    } catch (err) {
      if (err.name !== 'AbortError' && !(user && err.status === 401)) {
        setError(user ? 'Sign out unconfirmed. Please try again.' : err.message)
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  if (restore === 'loading') return <main role="status">Checking session…</main>
  if (restore === 'failed') return <main>Could not check your session.
    <button onClick={() => setRestore('loading')}>Retry</button></main>
  if (user) return <Shell user={user} busy={busy} error={error} logout={handleSubmit} />
  return <Auth busy={busy} error={error} handleSubmit={handleSubmit}
    clearError={() => setError('')} />
}
