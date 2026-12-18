import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'

const baseURL = import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '') + '/api'

const requestOptions = {
  timeout: 15000,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
}

export const api = axios.create({ ...requestOptions, baseURL })
export const authApi = axios.create({
  ...requestOptions,
  baseURL: baseURL.replace(/\/api\/?$/, ''),
})

export default api

export function errorText(error) {
  const body = error.response?.data
  return Object.values(body?.errors || {}).flat().join(' ') || body?.message || error.message
}

export async function allPages(path, signal) {
  const rows = []
  for (let page = 1; ; page += 1) {
    const { data } = await api.get(path, { params: { page, per_page: 100 }, signal })
    rows.push(...data.data)
    if (page >= (data.meta?.last_page ?? 1)) return rows
  }
}

export function useResource(path, collection = false) {
  const [state, setState] = useState({})
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision(value => value + 1), [])
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const request = collection
      ? allPages(path, controller.signal)
      : api.get(path, { signal: controller.signal }).then(({ data }) => data.meta ? data : data.data ?? data)
    request.then(data => setState({ path, revision, data })).catch(error => {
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
