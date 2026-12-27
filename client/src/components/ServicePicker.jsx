import { useState } from 'react'
import { useList } from '../hooks/useList.js'
import { useRequest } from '../hooks/useRequest.js'
import { Field } from './Controls.jsx'
import { Feedback } from './Feedback.jsx'

export default function ServicePicker({ initial, onFilter }) {
  const list = useList('services')
  const { data } = list
  const [picked, setPicked] = useState(null)
  const [version, setVersion] = useState(0)
  const preset = useRequest(initial && 'services/' + initial, {}, version)
  const selected = picked ?? preset.data?.service
  const options = data?.items || []
  const choices = selected?._id && !options.some(item => item._id === selected._id)
    ? [selected, ...options] : options
  return <div className="grid gap-2 min-w-0">
    <Field label="Search services" type="search" maxLength={100} value={list.query}
      onChange={event => list.setQuery(event.target.value)}/>
    <label>Service
      <select name="serviceId" required={!onFilter} value={selected?._id || ''}
        onChange={event => {
          setPicked(choices.find(item => item._id === event.target.value) || {})
          onFilter?.(event.target.value)
        }}>
        <option value="">{onFilter ? 'All services' : 'Select a service'}</option>
        {choices.filter(item => item._id).map(item =>
          <option key={item._id} value={item._id}>{item.name} · {item.environment}</option>)}
      </select>
    </label>
    {preset.error && <Feedback error={preset.error} retry={() => setVersion(v => v + 1)}/>}
    <Feedback {...list} empty={data && !data.total && (list.query ? 'No services match.' : 'Add a service first.')}>
      {data?.total > data?.limit && <div className="row">
        <button type="button" disabled={data.page <= 1}
          onClick={() => list.change({ page: data.page - 1 })}>Previous services</button>
        <span>Page {data.page}</span>
        <button type="button" disabled={data.page >= 1000 || data.page * data.limit >= data.total}
          onClick={() => list.change({ page: data.page + 1 })}>Next services</button>
      </div>}
    </Feedback>
  </div>
}
