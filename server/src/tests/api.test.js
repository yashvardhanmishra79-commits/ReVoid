import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

process.env.NODE_ENV = 'test'
process.env.PORT = '4400'
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/revoid_test'
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.TRUST_PROXY = 'false'
process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters'
process.env.CSRF_SECRET = 'test-csrf-secret-at-least-32-characters'

const { default: app } = await import('../app.js')
const { errorHandler } = await import('../middleware/errorHandler.js')

let server
let baseUrl

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })

  const address = server.address()
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
})

test('health endpoint reports the current database state', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`)
  const body = await response.json()

  assert.equal(response.status, 200)
  assert.equal(body.success, true)
  assert.equal(body.message, 'ReVoid API is running')
  assert.equal(body.database, 'disconnected')
})

test('readiness endpoint rejects an unavailable database', async () => {
  const response = await fetch(`${baseUrl}/api/v1/ready`)
  const body = await response.json()

  assert.equal(response.status, 503)
  assert.equal(body.success, false)
  assert.equal(body.message, 'ReVoid API is not ready')
  assert.equal(body.database, 'disconnected')
})

test('malformed JSON receives a controlled 400 response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: '{bad json',
  })
  const body = await response.json()

  assert.equal(response.status, 400)
  assert.deepEqual(body, {
    success: false,
    message: 'Malformed JSON payload',
  })
})

test('oversized JSON receives a controlled 413 response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: 'x'.repeat(12_000),
  })
  const body = await response.json()

  assert.equal(response.status, 413)
  assert.equal(body.success, false)
  assert.equal(body.message, 'request entity too large')
})

test('generic errors do not expose internal details', () => {
  let statusCode
  let responseBody
  const response = {
    headersSent: false,
    status(code) {
      statusCode = code
      return this
    },
    json(body) {
      responseBody = body
      return this
    },
  }

  errorHandler(new Error('sensitive internal detail'), {}, response, () => {})

  assert.equal(statusCode, 500)
  assert.deepEqual(responseBody, {
    success: false,
    message: 'Internal server error',
  })
})
