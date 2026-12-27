export const pages = ['Dashboard', 'Services', 'Incidents']

export function route(hash) {
  const [name, id, report] = hash.slice(1).split('/')
  return {
    page: pages.find(p => p.toLowerCase() === name) || pages[0],
    create: id === 'new',
    report: id === 'report' && /^[a-f0-9]{24}$/.test(report) ? report : undefined,
    id: /^[a-f0-9]{24}$/.test(id) ? id : undefined
  }
}

export function sameRoute(a, b) {
  return a.page === b.page && a.create === b.create && a.id === b.id && a.report === b.report
}

// Hash changes are queued. A newer URL may already be active, and both
// the bare workspace URL and #dashboard render the same destination.
export function navigationTarget(current, event, location) {
  if (event.newURL !== location.href) return null
  const next = route(location.hash)
  return sameRoute(current, next) ? null : next
}
