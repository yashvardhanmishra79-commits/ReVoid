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
  EMAIL_PROVIDER: 'resend',
  EMAIL_API_KEY: 're_test_key',
  EMAIL_FROM: 'noreply@example.com',
  EMAIL_API_URL: 'https://api.resend.com/emails',
  PASSWORD_RESET_URL: 'https://app.example.com/reset-password',
  EMAIL_VERIFICATION_URL: 'https://app.example.com/verify-email',
  CLOUDINARY_CLOUD_NAME: 'revoid',
  CLOUDINARY_API_KEY: '123456789',
  CLOUDINARY_API_SECRET: 'cloudinary-test-secret',
  CLOUDINARY_AVATAR_UPLOAD_PRESET: 'revoid_avatar_signed',
  CLOUDINARY_BANNER_UPLOAD_PRESET: 'revoid_banner_signed',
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

test('production requires a real email provider and complete image storage credentials', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    EMAIL_PROVIDER: 'disabled',
    CLOUDINARY_API_SECRET: '',
  })

  assert.equal(result.success, false)
})

test('production rejects insecure email and frontend URLs', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    PASSWORD_RESET_URL: 'http://app.example.com/reset-password',
  })

  assert.equal(result.success, false)
})

test('production requires a sender domain instead of a local placeholder', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    EMAIL_FROM: 'noreply@revoid.local',
  })

  assert.equal(result.success, false)
})

test('Cloudinary credentials and signed upload preset must be configured together', () => {
  const result = environmentSchema.safeParse({
    ...baseEnvironment,
    CLOUDINARY_BANNER_UPLOAD_PRESET: '',
  })

  assert.equal(result.success, false)
})
