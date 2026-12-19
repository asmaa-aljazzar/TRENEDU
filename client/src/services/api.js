import axios from 'axios'

// Laravel can wait up to 45 seconds for the learning AI provider.
export const learningAiRequestOptions = { timeout: 60000 }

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

export default api

export function errorText(error) {
  if (error.code === 'ERR_NETWORK') return 'Could not reach Laravel. Check the server connection and try again.'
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

export function sessionRequest(path, data) {
    const apiBase = api.defaults.baseURL?.replace(/\/$/, "") || "/api";
    const baseURL = new URL("../", new URL(`${apiBase}/`, window.location.origin)).href;
    return api({
        url: path,
        baseURL,
        method: path === "sanctum/csrf-cookie" ? "get" : "post",
        headers: { Accept: "application/json" },
        data,
    });
}
