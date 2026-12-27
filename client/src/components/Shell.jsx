import Dashboard from '../pages/Dashboard.jsx'
import Incidents from '../pages/Incidents.jsx'
import Services from '../pages/Services.jsx'
import { useState, useLayoutEffect, useRef } from 'react'
import { pages, route, sameRoute, navigationTarget } from '../navigation.js'
import Brand, { Icon } from './Brand.jsx'
import Dialog from './Dialog.jsx'

export default function Shell({ user, busy, error, logout }) {
  const [current, setRoute] = useState(() => route(location.hash))
  const { page, id, report, create } = current
  const [drawer, setDrawer] = useState(false)
  const menu = useRef(null)
  const heading = useRef(null)
  const focusPage = useRef(false)
  useLayoutEffect(() => {
    if (focusPage.current && !drawer) {
      focusPage.current = false
      if (!document.querySelector('dialog[open]')) heading.current.focus()
    }
  }, [current, drawer])
  useLayoutEffect(() => {
    if (!drawer) return
    const mobile = window.matchMedia('(max-width: 959px)')
    function resize() {
      if (mobile.matches) return
      focusPage.current = true
      setDrawer(false)
    }
    mobile.addEventListener('change', resize)
    resize()
    return () => mobile.removeEventListener('change', resize)
  }, [drawer])
  useLayoutEffect(() => {
    function navigate(event) {
      const next = navigationTarget(current, event, window.location)
      if (!next) return
      focusPage.current = true
      setDrawer(false)
      setRoute(next)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [current])
  const nav = <nav aria-label="Workspace">{pages.map(name =>
    <a key={name} href={'#' + name.toLowerCase()} aria-current={page === name ? 'page' : undefined}
      onClick={event => {
        // Explicitly choosing the current page still dismisses the drawer.
        if (drawer && sameRoute(route(event.currentTarget.hash), route(location.hash))) {
          focusPage.current = true
          setDrawer(false)
        }
      }}><Icon name={name}/>{name}</a>)}</nav>
  return <div className="workspace">
    <aside><Brand/>{nav}</aside>
    <div className="min-w-0">
      <header className="row">
        <button ref={menu} className="menu" onClick={() => setDrawer(true)}
          aria-expanded={drawer} aria-haspopup="dialog">Menu</button>
        <div className="menu"><Brand/></div>
        <span aria-label="Account" className="ml-auto max-w-full truncate">{user.email}</span>
        <button disabled={busy} onClick={logout}>{busy ? 'Signing out…' : 'Sign out on all devices'}</button>
      </header>
      {drawer && <Dialog title="Navigation" drawer trigger={menu} close={() => setDrawer(false)}>{nav}</Dialog>}
      <main key={page + id + report + create}>
        {error && <p role="alert">{error}</p>}
        <p className="uppercase tracking-widest font-semibold text-xs eyebrow">Operations</p>
        <h1 tabIndex={-1} ref={heading}>{page}</h1>
        {page === 'Dashboard' && <Dashboard/>}
        {page === 'Incidents' && <Incidents create={create} id={id} initial={report}/>}
        {page === 'Services' && <Services create={create} id={id}/>}
      </main>
    </div>
  </div>
}
