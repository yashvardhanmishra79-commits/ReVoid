import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { api, clearCsrfToken } from '../services/api.js'

const originalAdapter = api.defaults.adapter

function createCsrfAdapter() {
  let cookieToken = null
  let nextTokenId = 0
  let rejectNextUnsafeRequest = false
  const unsafeRequests = []
  const cookieTokensAtRequest = []
  const csrfRequests = []

  function issueToken() {
    nextTokenId += 1
    cookieToken = `signed-csrf-${nextTokenId}`
    return cookieToken
  }

  function response(config, data, status = 200) {
    return Promise.resolve({ data, status, statusText: 'OK', headers: {}, config })
  }

  function rejectCsrf(config) {
    return Promise.reject({
      config,
      response: {
        config,
        status: 403,
        data: { message: 'Invalid CSRF token' },
      },
    })
  }

  return {
    adapter: async (config) => {
      if (config.url === '/auth/csrf') {
        csrfRequests.push(config)
        return response(config, {
          success: true,
          csrfToken: issueToken(),
          csrfTokenExpiresAt: Date.now() + 3_600_000,
        })
      }

      if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase())) {
        unsafeRequests.push(config)
        cookieTokensAtRequest.push(cookieToken)
        if (rejectNextUnsafeRequest) {
          rejectNextUnsafeRequest = false
          return rejectCsrf(config)
        }
        if (config.headers['x-csrf-token'] !== cookieToken) return rejectCsrf(config)

        if (config.url === '/auth/login') {
          const csrfToken = issueToken()
          return response(config, {
            success: true,
            user: { id: 'player-1', username: 'player' },
            csrfToken,
            csrfTokenExpiresAt: Date.now() + 3_600_000,
          })
        }
        if (config.url === '/auth/logout') {
          cookieToken = null
          return response(config, { success: true })
        }
      }

      return response(config, { success: true })
    },
    csrfRequests,
    unsafeRequests,
    cookieTokensAtRequest,
    expireNextRequest() {
      rejectNextUnsafeRequest = true
    },
    getCookieToken() {
      return cookieToken
    },
  }
}

describe('CSRF request integration', () => {
  let server

  beforeEach(() => {
    clearCsrfToken()
    server = createCsrfAdapter()
    api.defaults.adapter = server.adapter
  })

  afterEach(() => {
    api.defaults.adapter = originalAdapter
    clearCsrfToken()
  })

  test('initializes CSRF automatically for a fresh-session login and tracks rotation', async () => {
    const response = await api.post('/auth/login', {
      identifier: 'player@example.com',
      password: 'StrongPassword123!',
    })

    expect(response.data.user.username).toBe('player')
    expect(server.csrfRequests).toHaveLength(1)
    expect(server.unsafeRequests[0].headers['x-csrf-token']).not.toBe('')
    expect(server.unsafeRequests[0].withCredentials).toBe(true)
    expect(server.unsafeRequests[0].headers['x-csrf-token']).toBe(server.cookieTokensAtRequest[0])

    await api.patch('/users/me', { displayName: 'Updated Player' })
    expect(server.unsafeRequests[1].headers['x-csrf-token']).toBe(server.cookieTokensAtRequest[1])
  })

  test('serializes concurrent first requests behind one CSRF initialization', async () => {
    await Promise.all([
      api.post('/auth/forgot-password', { email: 'one@example.com' }),
      api.post('/auth/forgot-password', { email: 'two@example.com' }),
      api.post('/auth/forgot-password', { email: 'three@example.com' }),
    ])

    expect(server.csrfRequests).toHaveLength(1)
    expect(server.unsafeRequests).toHaveLength(3)
    expect(server.unsafeRequests.every((request) => request.withCredentials)).toBe(true)
  })

  test('refreshes an expired or rejected token once and retries the protected request', async () => {
    server.expireNextRequest()

    const response = await api.post('/auth/register', {
      username: 'new_player',
      email: 'new.player@example.com',
      password: 'StrongPassword123!',
    })

    expect(response.data.success).toBe(true)
    expect(server.csrfRequests).toHaveLength(2)
    expect(server.unsafeRequests).toHaveLength(2)
    expect(server.unsafeRequests[1].headers['x-csrf-token']).toBe(server.cookieTokensAtRequest[1])
  })

  test('supports logout and a subsequent fresh login', async () => {
    await api.post('/auth/login', { identifier: 'player', password: 'password' })
    await api.post('/auth/logout')
    await api.post('/auth/login', { identifier: 'player', password: 'password' })

    expect(server.csrfRequests).toHaveLength(2)
    expect(server.unsafeRequests).toHaveLength(3)
    expect(server.unsafeRequests.every((request) => request.withCredentials)).toBe(true)
    expect(server.unsafeRequests[2].headers['x-csrf-token']).toBe(server.cookieTokensAtRequest[2])
  })

  test('does not report the expected clean-session probe as an expired login', async () => {
    const onSessionExpired = vi.fn()
    const onSessionExpiredEvent = () => onSessionExpired()
    window.addEventListener('revoid:session-expired', onSessionExpiredEvent)
    api.defaults.adapter = async (config) =>
      Promise.reject({ config, response: { config, status: 401, data: {} } })

    try {
      await expect(api.get('/auth/me')).rejects.toMatchObject({ response: { status: 401 } })
      expect(onSessionExpired).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('revoid:session-expired', onSessionExpiredEvent)
    }
  })
})
