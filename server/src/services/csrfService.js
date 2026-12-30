import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'

function sign(value) {
  return createHmac('sha256', env.CSRF_SECRET).update(value).digest('base64url')
}

export function createCsrfToken(sessionVersion = null, issuedAt = Date.now()) {
  const randomValue = randomBytes(32).toString('base64url')
  const sessionValue = sessionVersion === null ? '-' : String(sessionVersion)
  const payload = `${randomValue}.${issuedAt}.${sessionValue}`
  return `${payload}.${sign(payload)}`
}

export function getCsrfTokenExpiresAt(token) {
  if (typeof token !== 'string') {
    return null
  }

  const issuedAt = Number(token.split('.')[1])
  if (!Number.isFinite(issuedAt) || issuedAt <= 0) {
    return null
  }

  return issuedAt + Math.min(env.CSRF_TOKEN_TTL_MS, env.CSRF_COOKIE_MAX_AGE_MS)
}

export function verifyCsrfToken(
  token,
  { sessionVersion = null, maxAgeMs = env.CSRF_TOKEN_TTL_MS, now = Date.now() } = {},
) {
  if (typeof token !== 'string') {
    return false
  }

  const [randomValue, issuedAtValue, sessionValue, providedSignature, extra] = token.split('.')

  if (!randomValue || !issuedAtValue || !sessionValue || !providedSignature || extra) {
    return false
  }

  const issuedAt = Number(issuedAtValue)

  if (!Number.isFinite(issuedAt) || issuedAt > now || now - issuedAt > maxAgeMs) {
    return false
  }

  const expectedSessionValue = sessionVersion === null ? '-' : String(sessionVersion)

  if (sessionValue !== expectedSessionValue) {
    return false
  }

  const payload = `${randomValue}.${issuedAtValue}.${sessionValue}`
  const expectedSignature = sign(payload)
  const providedBuffer = Buffer.from(providedSignature)
  const expectedBuffer = Buffer.from(expectedSignature)

  return (
    providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer)
  )
}
