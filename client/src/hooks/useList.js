import { useState, useEffect } from 'react'
import { useRequest } from './useRequest.js'

export function useList(path) {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({ page: 1, limit: 10 })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    function invalidate() { setVersion(v => v + 1) }
    window.addEventListener('workspace-updated', invalidate)
    return () => window.removeEventListener('workspace-updated', invalidate)
  }, [])
  const result = useRequest(path, filters, version)
  const { data } = result
  useEffect(() => {
    const timer = setTimeout(() => {
      const q = query.trim().slice(0, 100)
      setFilters(old => (old.q || '') === q ? old : { ...old, q, page: 1 })
    }, 300)
    return () => clearTimeout(timer)
  }, [query])
  useEffect(() => {
    if (data && !data.items.length && data.page > 1) {
      setFilters(old => ({ ...old, page: Math.max(1, Math.ceil(data.total / data.limit)) }))
    }
  }, [data])
  return { ...result, filters, query, setQuery,
    change: patch => setFilters(old => ({ ...old, page: 1, ...patch })),
    retry: () => setVersion(v => v + 1) }
}
