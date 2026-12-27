import { Feedback } from './Feedback.jsx'
import { Field } from './Controls.jsx'

export function Filters({ list, choices = {}, children }) {
  return <div className="row filters">
    <Field label="Search" type="search" maxLength={100} value={list.query}
      onChange={e => list.setQuery(e.target.value)}/>
    {Object.entries(choices).map(([key, options]) =>
      <Field key={key} label={key[0].toUpperCase() + key.slice(1)} options={['', ...options]} value={list.filters[key] || ''}
        onChange={e => list.change({ [key]: e.target.value })}/>)}
    {children}
    <button onClick={list.retry}>Refresh</button>
  </div>
}

export function DataList({ list, columns, empty = 'No matches. Try another search or filter.' }) {
  const { data } = list
  return <Feedback {...list} empty={data && !data.items.length && empty}>
    {data && <>
      <table><thead><tr>{Object.keys(columns).map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{data.items.map(item => <tr key={item._id}>
          {Object.entries(columns).map(([label, render]) =>
            <td key={label} data-label={label}>{render(item)}</td>)}
        </tr>)}</tbody>
      </table>
      <div className="row justify-end my-4">
        <span>{data.total} results · Page {data.page}</span>
        <button disabled={data.page <= 1} onClick={() => list.change({ page: data.page - 1 })}>Previous</button>
        <button disabled={data.page >= 1000 || data.page * data.limit >= data.total}
          onClick={() => list.change({ page: data.page + 1 })}>Next</button>
      </div>
    </>}
  </Feedback>
}
