import { useEffect, useState } from 'react'
import { currentUser, submit } from './api.js'

export default function App() {
  const [user, setUser] = useState(null)
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    currentUser().then(data => setUser(data.user))
      .catch(() => setError('Could not check your session. Please reload.'))
      .finally(() => setBusy(false))
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const path = user ? 'logout' : register ? 'register' : 'login'
      const data = await submit(path, Object.fromEntries(new FormData(event.currentTarget)))
      setUser(data.user)
      setRegister(false)
    } catch (err) {
      if (err.status === 401) setUser(null)
      setError(err.status ? err.message : 'Could not reach OpsPulse. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const title = user ? 'Signed in' : register ? 'Create account' : 'Sign in'
  const input = 'mt-2 w-full rounded-lg border border-slate-300 p-3 focus:outline-teal-700'
  return (
    <main className="grid min-h-dvh place-items-center bg-slate-100 p-5 text-slate-900">
      <section className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2 font-bold text-teal-800">
          <svg aria-hidden="true" className="size-8 rounded-lg bg-teal-800 p-1" viewBox="0 0 24 24">
            <path d="M1 12h5l4-9 4 18 4-9h5" fill="none" stroke="white" strokeWidth="2"/>
          </svg>
          OpsPulse
        </div>
        <h1 className="my-6 text-2xl font-semibold">{title}</h1>
        <form onSubmit={handleSubmit}>
          <fieldset disabled={busy} className="space-y-5 text-sm font-medium">
            {user ? <p className="break-all">{user.email}</p> : <>
              <label className="block">Email
                <input className={input} name="email" type="email" autoComplete="email"
                  maxLength={254} required />
              </label>
              <label className="block">Password
                <input className={input} name="password" type="password" required
                  autoComplete={register ? 'new-password' : 'current-password'}
                  minLength={10} maxLength={128} />
                {register && <span className="text-xs text-slate-600">Use 10–128 characters.</span>}
              </label>
            </>}
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <button className="w-full rounded-lg bg-teal-800 p-3 text-white hover:bg-teal-900 disabled:opacity-60">
              {busy ? 'Please wait…' : user ? 'Sign out on all devices' : title}
            </button>
            {!user && <button className="w-full text-teal-800 hover:underline" type="button"
              onClick={() => { setRegister(!register); setError('') }}>
              {register ? 'Already registered? Sign in' : 'Create account'}
            </button>}
          </fieldset>
        </form>
      </section>
    </main>
  )
}
