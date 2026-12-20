import axios from 'axios'

// Laravel can wait up to 45 seconds for the learning AI provider.
export const learningAiRequestOptions = { timeout: 110000 }

const configuredURL = import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL || 'http://localhost:8000'
const webBaseURL = configuredURL.replace(/\/+$/, '').replace(/\/api$/, '')
const baseURL = `${webBaseURL}/api`

const requestOptions = {
  timeout: 15000,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
}

export const api = axios.create({ ...requestOptions, baseURL })
export const authApi = axios.create({
  ...requestOptions,
  baseURL: webBaseURL,
})

let sessionController = new AbortController()
const sessionListeners = new Set()

export function getSessionSignal() {
  return sessionController.signal
}

export function subscribeToSessionChanges(listener) {
  sessionListeners.add(listener)
  return () => sessionListeners.delete(listener)
}

function sessionChanged() {
  const previousSession = sessionController
  sessionController = new AbortController()
  previousSession.abort()
  sessionListeners.forEach(listener => listener())
}

authApi.interceptors.response.use(response => {
  if (response.config.method === 'post' && ['/register', '/login', '/logout'].includes(response.config.url)) {
    sessionChanged()
  }
  return response
}, error => {
  if (error.response?.status === 401 && error.config?.method === 'post' && error.config.url === '/logout') {
    sessionChanged()
    return error.response
  }
  return Promise.reject(error)
})

export default api

export function errorText(error) {
  if (error.code === 'ERR_NETWORK') return 'Could not reach Laravel. Check the server connection and try again.'
  const body = error.response?.data
  if (body?.code === 'mail_unavailable') return 'Verification email could not be sent right now. Please try again later.'
  if (error.response?.status === 504) return 'The service Laravel called did not respond in time. Try again.'
  if (error.response?.status >= 500) return 'The server could not complete this request. Please try again later.'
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

export function sessionRequest(path, data) {
  const url = `/${path}`
  return path === 'sanctum/csrf-cookie' ? authApi.get(url) : authApi.post(url, data)
}
