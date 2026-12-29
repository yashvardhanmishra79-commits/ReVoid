import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.NODE_ENV = 'test'
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/revoid_env_test'
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters'
process.env.CSRF_SECRET = 'test-csrf-secret-at-least-32-characters'
process.env.TRUST_PROXY = 'false'

const { environmentSchema } = await import('../config/env.js')

const baseEnvironment = {
  NODE_ENV: 'production',
  PORT: '4400',
  MONGO_URI: 'mongodb://127.0.0.1:27017/revoid',
  CLIENT_URL: 'https://app.example.com',
  TRUST_PROXY: 'false',
  JWT_SECRET: 'production-jwt-secret-at-least-32-characters',
  CSRF_SECRET: 'production-csrf-secret-at-least-32-characters',
  AUTH_COOKIE_SECURE: 'true',
  CSRF_COOKIE_SECURE: 'true',
  AUTH_COOKIE_SAME_SITE: 'lax',
  CSRF_COOKIE_SAME_SITE: 'lax',
  ALLOW_COOKIE_DOMAIN: 'false',
}

test('production rejects insecure cookie settings', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    AUTH_COOKIE_SECURE: 'false',
    CSRF_COOKIE_SECURE: 'false',
  })

  assert.equal(result.success, false)
})

test('production rejects SameSite=None without Secure', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    AUTH_COOKIE_SAME_SITE: 'none',
    CSRF_COOKIE_SAME_SITE: 'none',
    AUTH_COOKIE_SECURE: 'false',
    CSRF_COOKIE_SECURE: 'false',
  })

  assert.equal(result.success, false)
})

test('cookie domain requires explicit deployment allowance', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    AUTH_COOKIE_DOMAIN: 'example.com',
    CSRF_COOKIE_DOMAIN: 'example.com',
  })

  assert.equal(result.success, false)
})

test('authentication and CSRF cookie domains must match', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    AUTH_COOKIE_DOMAIN: 'app.example.com',
    CSRF_COOKIE_DOMAIN: 'csrf.example.com',
    ALLOW_COOKIE_DOMAIN: 'true',
  })

  assert.equal(result.success, false)
})
