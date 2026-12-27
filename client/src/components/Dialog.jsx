import { useLayoutEffect, useRef } from 'react'

export default function Dialog({ title, close, busy, children, drawer, trigger }) {
  const ref = useRef(null)
  const closeButton = useRef(null)
  useLayoutEffect(() => {
    const node = ref.current
    const previous = trigger?.current ?? node.ownerDocument.activeElement
    node.showModal()
    closeButton.current.focus({ preventScroll: true })
    return () => {
      node.close()
      if (previous?.isConnected && previous.getClientRects().length) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [trigger])

  // showModal makes the background inert. Loop at the drawer boundaries
  // so Tab doesn't move into browser chrome at either end.
  function handleDrawerKey(event) {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return
    const links = event.currentTarget.querySelectorAll('nav a[href]')
    const first = closeButton.current
    const last = links[links.length - 1] ?? first
    if (event.target === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const destination = event.shiftKey ? last : first
      destination.focus()
    }
  }
  return <dialog ref={ref} className={drawer ? 'drawer' : ''} aria-label={title}
    onKeyDown={drawer ? handleDrawerKey : undefined}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <div className="row justify-between mb-5">
      <h2>{title}</h2>
      <button ref={closeButton} type="button" disabled={busy} onClick={close}>Close</button>
    </div>
    {children}
  </dialog>
}
