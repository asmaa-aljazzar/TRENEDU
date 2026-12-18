import { useCallback, useEffect, useState } from 'react'
import { allPages, api } from '../services/api'

export function useResource(path, collection = false) {
  const [state, setState] = useState({})
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision(value => value + 1), [])
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const request = collection
      ? allPages(path, controller.signal).then(data => ({ data }))
      : api.get(path, { signal: controller.signal }).then(({ data }) => ({
          data: data.data ?? data,
          meta: data.meta,
        }))
    request.then(result => setState({ path, revision, ...result })).catch(error => {
      if (!controller.signal.aborted) setState({ path, revision, error })
    })
    return () => controller.abort()
  }, [path, collection, revision])
  return {
    ...(state.path === path && state.revision === revision ? state : { loading: Boolean(path) }),
    reload,
  }
}

export function useMutation() {
  const [status, setStatus] = useState({})
  async function run(action) {
    setStatus({ pending: true })
    try {
      const value = await action()
      setStatus({ success: true })
      return value
    } catch (error) {
      setStatus({ error })
    }
  }
  return { ...status, run }
}
