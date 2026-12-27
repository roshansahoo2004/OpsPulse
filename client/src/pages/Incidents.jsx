import { useList } from '../hooks/useList.js'
import Resource from '../components/Resource.jsx'
import IncidentForm, { serviceName, severity, status } from '../components/IncidentForm.jsx'
import ServicePicker from '../components/ServicePicker.jsx'
import { Badge, date } from '../components/Controls.jsx'

function Details({ item }) {
  return <div className="grid gap-3">
    <h2>{item.title}</h2>
    <p>{serviceName(item)}</p>
    <p><Badge value={item.severity}/> <Badge value={item.status}/></p>
    <p className="whitespace-pre-wrap">{item.description || 'No description'}</p>
    <p>Created · {date(item.createdAt)}</p>
    <p>Resolved · {date(item.resolvedAt)}</p>
    <p className="whitespace-pre-wrap">Resolution notes · {item.resolutionNotes || '—'}</p>
  </div>
}

export default function Incidents({ id, initial, create }) {
  const list = useList('incidents')
  return <Resource create={create} list={list} id={id} initial={initial} name="incident" action="Report Incident"
    confirm="This permanently removes the incident." notice="Track open issues and record resolutions."
    choices={{ severity, status }} filters={<details className="w-full">
      <summary className="cursor-pointer py-3">Filter by service {list.filters.serviceId && '· Active'}</summary>
      <ServicePicker onFilter={serviceId => list.change({ serviceId })}/>
    </details>}
    Form={IncidentForm} Details={Details} columns={open => ({
      Incident: item => <button className="link" onClick={() => open('Details', item)}>{item.title}</button>,
      Service: serviceName,
      Severity: item => <Badge value={item.severity}/>,
      Status: item => <Badge value={item.status}/>,
      Created: item => date(item.createdAt)
    })}/>
}
