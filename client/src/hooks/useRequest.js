import { useEffect, useState } from 'react'
import { read } from '../api.js'

export function useRequest(path, filters = {}, version = 0) {
  const key = JSON.stringify([path, filters, version])
  const [result, setResult] = useState({})
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const save = value => {
      if (!controller.signal.aborted) setResult({ key, ...value })
    }
    read(path, JSON.parse(key)[1], controller.signal)
      .then(data => save({ data }), error => save({ error }))
    return () => controller.abort()
  }, [key, path])
  return result.key === key ? result : { loading: Boolean(path) }
}
