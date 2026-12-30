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
  REQUIRE_EMAIL_VERIFICATION: 'true',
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

test('authentication and CSRF cookies require matching path and transport policies', () => {
  const differentPath = environmentSchema.safeParse({
    ...baseEnvironment,
    CSRF_COOKIE_PATH: '/api/v1/auth',
  })
  const differentSameSite = environmentSchema.safeParse({
    ...baseEnvironment,
    AUTH_COOKIE_SAME_SITE: 'none',
  })
  const differentSecure = environmentSchema.safeParse({
    ...baseEnvironment,
    CSRF_COOKIE_SECURE: 'false',
  })

  assert.equal(differentPath.success, false)
  assert.equal(differentSameSite.success, false)
  assert.equal(differentSecure.success, false)
})

test('production requires HTTPS URLs, Resend and all Cloudinary settings', () => {
  const noEmail = environmentSchema.safeParse({ ...baseEnvironment, EMAIL_PROVIDER: 'disabled' })
  const insecureReset = environmentSchema.safeParse({
    ...baseEnvironment,
    PASSWORD_RESET_URL: 'http://app.example.com/reset-password',
  })
  const missingCloudinary = environmentSchema.safeParse({
    ...baseEnvironment,
    CLOUDINARY_BANNER_UPLOAD_PRESET: '',
  })
  const localSender = environmentSchema.safeParse({
    ...baseEnvironment,
    EMAIL_FROM: 'noreply@revoid.local',
  })
  const noVerification = environmentSchema.safeParse({
    ...baseEnvironment,
    REQUIRE_EMAIL_VERIFICATION: 'false',
  })
  assert.equal(noEmail.success, false)
  assert.equal(insecureReset.success, false)
  assert.equal(missingCloudinary.success, false)
  assert.equal(localSender.success, false)
  assert.equal(noVerification.success, false)
})
