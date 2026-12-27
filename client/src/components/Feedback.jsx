export function Feedback({ loading, error, retry, empty, children }) {
  if (loading) return <div className="panel secondary" role="status">Loading…
    <div className="h-12 mt-3 rounded-lg skeleton"/></div>
  if (error) return <div className="panel" role="alert">{error.message}
    <button onClick={retry} type="button">Retry</button></div>
  if (empty) return <div className="panel text-center secondary">{empty}</div>
  return children
}

export function Notice({ message, tone }) {
  return <div role="status" className={tone ? 'notice tone-' + tone : 'notice'}>{message}</div>
}
