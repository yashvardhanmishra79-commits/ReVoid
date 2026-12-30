import axios from 'axios'

const apiBaseUrl = import.meta.env.VITE_API_URL?.trim()
const csrfHeaderName = import.meta.env.VITE_CSRF_HEADER_NAME?.trim() || 'x-csrf-token'
let csrfToken = null
let csrfTokenExpiresAt = 0
let csrfRefreshPromise = null

const unsafeMethods = new Set(['post', 'put', 'patch', 'delete'])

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

export function setCsrfToken(token, expiresAt) {
  csrfToken = token
  csrfTokenExpiresAt = Number.isFinite(expiresAt) ? expiresAt : 0
}

export function clearCsrfToken() {
  csrfToken = null
  csrfTokenExpiresAt = 0
}

export async function ensureCsrfToken({ forceRefresh = false } = {}) {
  const refreshSoonThresholdMs = 30_000
  if (
    !forceRefresh &&
    csrfToken &&
    (!csrfTokenExpiresAt || Date.now() + refreshSoonThresholdMs < csrfTokenExpiresAt)
  ) {
    return csrfToken
  }

  if (!csrfRefreshPromise) {
    csrfRefreshPromise = api
      .get('/auth/csrf')
      .then(({ data }) => {
        if (!data?.csrfToken) {
          throw new Error('Unable to initialize secure requests')
        }
        setCsrfToken(data.csrfToken, data.csrfTokenExpiresAt)
        return data.csrfToken
      })
      .finally(() => {
        csrfRefreshPromise = null
      })
  }

  return csrfRefreshPromise
}

api.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase()

  if (method && unsafeMethods.has(method)) {
    return ensureCsrfToken().then((token) => {
      config.headers[csrfHeaderName] = token
      return config
    })
  }

  return config
})

api.interceptors.response.use(
  (response) => {
    if (response.data?.csrfToken) {
      setCsrfToken(response.data.csrfToken, response.data.csrfTokenExpiresAt)
    } else if (response.config.url?.split('?')[0] === '/auth/logout') {
      clearCsrfToken()
    }
    return response
  },
  async (error) => {
    const requestPath = error?.config?.url?.split('?')[0]
    const isAnonymousAuthenticationRequest = ['/auth/login', '/auth/register'].includes(requestPath)
    const isSessionProbe = ['/auth/me', '/admin/me'].includes(requestPath)
    const config = error?.config
    const isInvalidCsrf =
      error?.response?.status === 403 &&
      error?.response?.data?.message === 'Invalid CSRF token' &&
      config &&
      unsafeMethods.has(config.method?.toLowerCase()) &&
      !config.__csrfRetried

    if (isInvalidCsrf) {
      config.__csrfRetried = true
      try {
        const token = await ensureCsrfToken({ forceRefresh: true })
        config.headers[csrfHeaderName] = token
        return api.request(config)
      } catch (refreshError) {
        return Promise.reject(refreshError)
      }
    }

    if (
      error?.response?.status === 401 &&
      !isAnonymousAuthenticationRequest &&
      !isSessionProbe &&
      typeof window !== 'undefined'
    ) {
      clearCsrfToken()
      window.dispatchEvent(new Event('revoid:session-expired'))
    }

    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error, fallback = 'Something went wrong') {
  return error?.response?.data?.message || error?.message || fallback
}
