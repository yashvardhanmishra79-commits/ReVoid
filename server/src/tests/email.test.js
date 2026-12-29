import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.NODE_ENV = 'test'
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/revoid_email_test'
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters'
process.env.CSRF_SECRET = 'test-csrf-secret-at-least-32-characters'
process.env.EMAIL_PROVIDER = 'resend'
process.env.EMAIL_API_KEY = 'test-resend-key'
process.env.EMAIL_API_URL = 'https://api.resend.test/emails'
process.env.EMAIL_FROM = 'noreply@example.com'
process.env.EMAIL_REPLY_TO = 'support@example.com'

const { sendEmailVerificationEmail, sendPasswordResetEmail } =
  await import('../services/emailService.js')

test('Resend email provider delivers verification email', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return new Response(JSON.stringify({ id: 'email-id' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const delivered = await sendEmailVerificationEmail({
    email: 'player@example.com',
    token: 'verification-token',
  })

  assert.equal(delivered, true)
  assert.equal(request.url, 'https://api.resend.test/emails')
  assert.ok(request.options.headers['Idempotency-Key'])
  assert.equal(request.options.headers.Authorization, 'Bearer test-resend-key')
  assert.equal(JSON.parse(request.options.body).to[0], 'player@example.com')
})

test('Resend email provider retries and returns false on failure', async () => {
  let attempts = 0
  globalThis.fetch = async () => {
    attempts += 1
    return new Response(JSON.stringify({ message: 'failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const delivered = await sendPasswordResetEmail({
    email: 'player@example.com',
    token: 'reset-token',
  })

  assert.equal(delivered, false)
  assert.equal(attempts, 2)
})
