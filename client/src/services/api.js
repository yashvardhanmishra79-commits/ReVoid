import axios from 'axios'

const apiBaseUrl = import.meta.env.VITE_API_URL?.trim()
const csrfHeaderName = import.meta.env.VITE_CSRF_HEADER_NAME?.trim() || 'x-csrf-token'
let csrfToken = null

if (import.meta.env.PROD && !apiBaseUrl) {
  throw new Error('VITE_API_URL is required for production builds')
}

export const api = axios.create({
  baseURL: apiBaseUrl || 'http://localhost:4400/api/v1',
  timeout: 10_000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function setCsrfToken(token) {
  csrfToken = token
}

api.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase()

  if (csrfToken && method && ['post', 'put', 'patch', 'delete'].includes(method)) {
    config.headers[csrfHeaderName] = csrfToken
  }

  return config
})

export function getApiErrorMessage(error, fallback = 'Something went wrong') {
  return error?.response?.data?.message || error?.message || fallback
}
