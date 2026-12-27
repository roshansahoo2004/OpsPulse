import { useLayoutEffect, useRef, useState } from 'react'
import { useRequest } from '../hooks/useRequest.js'
import { write } from '../api.js'
import Dialog from './Dialog.jsx'
import { Feedback, Notice } from './Feedback.jsx'
import { Actions } from './Controls.jsx'
import { DataList, Filters } from './DataList.jsx'

export default function Resource({ list, name, id, choices, filters, columns, Form, Details,
  confirm, initial, create, action, extra, notice }) {
  const path = name + 's'
  const [modal, setModal] = useState(id ? { id, mode: 'Details' } : initial || create ? { mode: 'New', initial } : null)
  const [version, setVersion] = useState(0)
  const detail = useRequest(modal?.id && path + '/' + modal.id, {}, version)
  const item = detail.data?.[name]
  const [error, setError] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const mounted = useRef(false)
  const [origin] = useState(() => location.hash)
  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  function open(mode, record) {
    setError(null)
    if (!modal) setVersion(v => v + 1)
    setModal({ mode, id: record?._id })
  }
  function close() {
    setModal(null)
    setError(null)
    if ((id || initial || create) && location.hash === origin) history.replaceState(null, '', '#' + path)
  }
  function reload() {
    setError(null)
    setVersion(v => v + 1)
    list.retry()
  }
  const deleting = modal?.mode === 'Delete'
  async function save(event) {
    event.preventDefault()
    if (lock.current) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (name === 'service' && fields.url) {
      try {
        const url = new URL(fields.url)
        if (url.username || url.password) throw new Error()
      } catch {
        setError(new Error('Enter a public URL without credentials.'))
        return
      }
      if (item?.url === fields.url) delete fields.url
    }
    lock.current = true
    setBusy(true)
    setError(null)
    try {
      await write(item ? path + '/' + item._id : path, deleting ? 'DELETE' : item ? 'PATCH' : 'POST', fields)
      if (!mounted.current) return
      close()
      setMessage(name + (deleting ? ' deleted.' : ' saved.'))
    } catch (err) {
      setError(err)
      if (err.status === 409 || err.status === 404 || deleting) list.retry()
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return <>
    <div className="row justify-between">
      <span className="secondary">{notice}</span>
      <button className="primary" onClick={() => open('New')}>{action}</button>
    </div>
    <Filters list={list} choices={choices}>{filters}</Filters>
    <Notice message={message} tone="success"/>
    <DataList list={list} columns={columns(open)}/>
    {extra}
    {modal && <Dialog title={modal.mode === 'New' ? action : modal.mode + ' · ' + name}
      close={close} busy={busy}>
      <Feedback {...detail} retry={reload}>
        {modal.mode === 'Details' ? item && <>
          <Details item={item}/>
          <div className="row mt-5">
            <button className="primary" onClick={() => open('Edit', item)}>Edit</button>
            <button onClick={() => open('Delete', item)}>Delete</button>
          </div>
        </> : <form onSubmit={save}>
          <fieldset disabled={busy}>
            {deleting ? <p>Delete <strong>{item?.name || item?.title}</strong>? {confirm}</p>
              : <Form item={item} initial={modal.initial}/>}
            {error && <div role="alert">{error.message}
              {error.status === 409 && <button type="button" onClick={reload}>Reload</button>}
            </div>}
            <Actions busy={busy} close={close} danger={deleting} label={deleting ? 'Confirm delete' : 'Save'}/>
          </fieldset>
        </form>}
      </Feedback>
    </Dialog>}
  </>
}
