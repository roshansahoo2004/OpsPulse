export function Field({ label, options, multiline, ...props }) {
  return <label>{label}
    {options ? <select {...props}>{options.map(value =>
      <option key={value} value={value}>{value || 'All'}</option>)}</select>
      : multiline ? <textarea rows="4" {...props}/> : <input {...props}/>}
  </label>
}

export function Badge({ value }) {
  return <span className={'badge tone-' + value} data-tone={value}><span aria-hidden="true">● </span>{value}</span>
}

export function Actions({ busy, close, label, danger }) {
  return <div className="row justify-end mt-5">
    <button type="button" disabled={busy} onClick={close}>Cancel</button>
    <button className={danger ? 'danger' : 'primary'} disabled={busy}>{busy ? 'Saving…' : label}</button>
  </div>
}

export const date = value => value ? new Date(value).toLocaleString() : '—'
