import { useRef, useState } from 'react'
import { write } from '../api.js'
import { useList } from '../hooks/useList.js'
import { Badge, date } from '../components/Controls.jsx'
import { Notice } from '../components/Feedback.jsx'
import Resource from '../components/Resource.jsx'
import ServiceForm, { environments } from '../components/ServiceForm.jsx'

function displayUrl(value) {
  try {
    const url = new URL(value)
    return url.origin + url.pathname + (url.search ? '?…' : '')
  } catch {
    return 'Invalid URL'
  }
}

function observation(item) {
  return <div>{item.responseTimeMs == null ? '—' : item.responseTimeMs + ' ms'}
    <div className="text-xs secondary">{item.lastCheckedAt ? date(item.lastCheckedAt) : 'Never checked'}</div>
  </div>
}

function Details({ item }) {
  return <div className="grid gap-3">
    <h2>{item.name}</h2><p>{displayUrl(item.url)}</p><p>{item.description || 'No description'}</p>
    <div>{item.environment} · <Badge value={item.status}/></div>{observation(item)}
  </div>
}

export default function Services({ id, create }) {
  const list = useList('services')
  const locks = useRef(new Set())
  const [pending, setPending] = useState([])
  const [notice, setNotice] = useState({})
  async function check(item) {
    if (locks.current.has(item._id)) return
    locks.current.add(item._id)
    setPending([...locks.current])
    try {
      const { service } = await write('services/' + item._id + '/check', 'POST')
      setNotice({ message: service.name + ' is ' + service.status + '.', tone: service.status })
    } catch (err) {
      const hint = { 422: 'Target blocked. Review the public URL.', 409: 'Conflict. Refresh before retrying.',
        429: 'Check capacity reached. Try again later.' }
      setNotice({ message: hint[err.status] || err.message, tone: hint[err.status] ? 'warning' : 'error' })
    } finally {
      locks.current.delete(item._id)
      setPending([...locks.current])
    }
  }
  return <>
    <Notice {...notice}/>
    <Resource create={create} list={list} id={id} name="service" action="Add service"
      notice="Health reflects the last manual check."
      confirm="Incidents retain their original service name and history."
      choices={{ environment: environments, status: ['unknown', 'online', 'offline', 'degraded'] }}
      Form={ServiceForm} Details={Details} columns={open => ({
        Service: item => <><button className="link" onClick={() => open('Details', item)}>{item.name}</button>
          <div className="text-xs secondary">{displayUrl(item.url)}</div></>,
        Environment: item => item.environment,
        Health: item => <Badge value={item.status}/>,
        'Last check': observation,
        Actions: item => <div className="row">
          <button disabled={pending.includes(item._id)} onClick={() => check(item)}>
            {pending.includes(item._id) ? 'Checking…' : 'Check now'}
          </button>
          {['offline', 'degraded'].includes(item.status) &&
            <a className="action" href={'#incidents/report/' + item._id}>Report Incident</a>}
        </div>
      })}/>
  </>
}
