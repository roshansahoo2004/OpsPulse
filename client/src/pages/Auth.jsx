import Brand from '../components/Brand.jsx'
import { useState } from 'react'

export default function Auth({ user, busy, error, handleSubmit, clearError }) {
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const title = user ? 'Signed in' : register ? 'Create account' : 'Sign in'
  return (
    <main className="auth grid min-h-dvh place-items-center p-5">
      <section className="w-full max-w-sm p-8">
        <Brand/>
        <h1 className="my-6 text-2xl font-semibold">{title}</h1>
        {!user && <p className="mb-6 text-sm secondary">
          {register ? 'Create your private monitoring workspace.' : 'Monitor services and track incidents in one place.'}
        </p>}
        <form key={title} onSubmit={event => handleSubmit(event, register)} aria-busy={busy}>
          <fieldset disabled={busy} className="space-y-5 text-sm font-medium">
            {user ? <p aria-label="Account" className="break-all">{user.email}</p> : <>
              <label className="block">Email
                <input className="mt-2" name="email" type="email" autoComplete="email"
                  maxLength={254} required />
              </label>
              <label className="block">Password
                <input className="mt-2" name="password" type={visible ? 'text' : 'password'} required
                  autoComplete={register ? 'new-password' : 'current-password'}
                  minLength={10} maxLength={128} />
                {register && <span className="text-xs secondary">Use 10–128 characters.</span>}
              </label>
              <button type="button" className="min-h-11" onClick={() => setVisible(!visible)}>{visible ? "Hide password" : "Show password"}</button>
            </>}
            {error && <p role="alert">{error}</p>}
            <button className="w-full rounded-lg primary p-3">
              {busy ? 'Please wait…' : user ? 'Sign out on all devices' : title}
            </button>
            {!user && <button className="min-h-11 w-full" type="button"
              onClick={() => { setRegister(!register); setVisible(false); clearError() }}>
              {register ? 'Already registered? Sign in' : 'Create account'}
            </button>}
          </fieldset>
        </form>
      </section>
    </main>
  )
}
