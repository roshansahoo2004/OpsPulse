function Distribution({ title, counts, total }) {
  return <section className="panel">
    <h2>{title}</h2>
    {Object.entries(counts).map(([label, value]) =>
      <div key={label} className="mt-4">
        <div className="flex justify-between capitalize mb-1"><span>{label}</span><strong>{value}</strong></div>
        <div aria-hidden="true" className="rounded-full h-2 track overflow-hidden">
          <div className={'h-full rounded-full tone-' + label} style={{
            width: (total ? Math.min(100, 100 * value / total) : 0) + '%'
          }}/>
        </div>
      </div>)}
  </section>
}

export default function Stats({ services, incidents }) {
  const { total, ...health } = services
  const metrics = {
    Services: total, Incidents: incidents.total, Active: incidents.active,
    Resolved: incidents.resolved, 'Critical active': incidents.criticalActive
  }
  return <>
    <dl className="grid gap-3 grid-cols-2 lg:grid-cols-5 my-5">
      {Object.entries(metrics).map(([label, count]) =>
        <div className="panel" key={label}>
          <dt className="secondary">{label}</dt>
          <dd className="text-3xl mt-2 font-semibold tabular-nums" data-metric={label}>{count}</dd>
        </div>)}
    </dl>
    <div className="grid gap-4 md:grid-cols-3">
      <Distribution title="Service health" counts={health} total={total}/>
      <Distribution title="Incident severity" counts={incidents.bySeverity} total={incidents.total}/>
      <Distribution title="Incident status" counts={incidents.byStatus} total={incidents.total}/>
    </div>
  </>
}
