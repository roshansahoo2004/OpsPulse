import { useState } from 'react'
import ServicePicker from './ServicePicker.jsx'
import { Field } from './Controls.jsx'

export const severity = ['low', 'medium', 'high', 'critical']
export const status = ['open', 'investigating', 'resolved']

export function serviceName(item) {
  return item.serviceNameSnapshot + (item.serviceId == null ? ' (deleted service)' : '')
}

export default function IncidentForm({ item, initial }) {
  const [state, setState] = useState(item?.status)
  return <>
    {item ? <p>Service · {serviceName(item)}</p> : <ServicePicker initial={initial}/>}
    <Field name="title" label="Title" required pattern={String.raw`.*\S.*`} maxLength={150} defaultValue={item?.title}/>
    <Field name="severity" label="Severity" options={severity} defaultValue={item?.severity || 'medium'}/>
    <Field name="description" label="Description" multiline maxLength={2000} defaultValue={item?.description}/>
    {item && <Field name="status" label="Status" value={state} onChange={e => setState(e.target.value)}
      options={item.status === 'resolved' ? ['resolved', 'open'] : status}/>}
    {state === 'resolved' && <Field name="resolutionNotes" label="Resolution notes" multiline
      maxLength={2000} defaultValue={item.resolutionNotes}/>}
  </>
}
