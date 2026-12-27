import { useEffect, useState } from 'react'
import { useRequest } from '../hooks/useRequest.js'
import { Feedback } from '../components/Feedback.jsx'
import { Badge, date } from '../components/Controls.jsx'
import Stats from '../components/Stats.jsx'

function Recent({ title, path, items, empty }) {
  return <section className="panel">
    <h2 className="mb-3">{title}</h2>
    {!items.length && <p className="secondary">{empty}</p>}
    {items.slice(0, 5).map(item => <a key={item._id} href={'#' + path + '/' + item._id}
      className="row justify-between py-3 recent">
      <div><strong>{item.title || item.name}</strong>
        <div className="text-xs secondary mt-1">{date(item.lastCheckedAt || item.createdAt)}</div>
      </div>
      <Badge value={item.status}/>
    </a>)}
  </section>
}

export default function Dashboard() {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const invalidate = () => setVersion(v => v + 1)
    window.addEventListener('workspace-updated', invalidate)
    return () => window.removeEventListener('workspace-updated', invalidate)
  }, [])
  const result = useRequest('dashboard/stats', {}, version)
  const { data } = result
  const retry = () => setVersion(v => v + 1)
  return <>
    <div className="row justify-between">
      <p className="secondary">Health updates only when you run a manual check.</p>
      <div className="row">
        <button onClick={retry}>Refresh</button>
        <a className="action" href="#incidents/new">Report Incident</a>
        <a className="action primary" href="#services/new">Add service</a>
      </div>
    </div>
    <Feedback {...result} retry={retry}>
      {data && <>
        {!data.services.total && <div className="notice">Add your first service, then select Check now to see its health.</div>}
        <Stats {...data}/>
        <div className="grid gap-4 mt-4 md:grid-cols-2">
          <Recent title="Recent checks" path="services" items={data.recentlyCheckedServices} empty="No checks recorded."/>
          <Recent title="Recent incidents" path="incidents" items={data.recentIncidents} empty="No incidents reported."/>
        </div>
      </>}
    </Feedback>
  </>
}
