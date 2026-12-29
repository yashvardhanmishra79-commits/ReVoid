import { env } from '../config/env.js'

function authCookieOptions() {
  return {
    httpOnly: true,
    secure: env.AUTH_COOKIE_SECURE,
    sameSite: env.AUTH_COOKIE_SAME_SITE,
    path: env.AUTH_COOKIE_PATH,
    domain: env.AUTH_COOKIE_DOMAIN,
    maxAge: env.AUTH_COOKIE_MAX_AGE_MS,
  }
}

function csrfCookieOptions() {
  return {
    httpOnly: true,
    secure: env.CSRF_COOKIE_SECURE,
    sameSite: env.CSRF_COOKIE_SAME_SITE,
    path: env.CSRF_COOKIE_PATH,
    domain: env.CSRF_COOKIE_DOMAIN,
    maxAge: env.CSRF_COOKIE_MAX_AGE_MS,
  }
}

export function setAuthCookie(response, token) {
  response.cookie(env.AUTH_COOKIE_NAME, token, authCookieOptions())
}

export function clearAuthCookie(response) {
  response.clearCookie(env.AUTH_COOKIE_NAME, {
    ...authCookieOptions(),
    maxAge: undefined,
  })
}

export function setCsrfCookie(response, token) {
  response.cookie(env.CSRF_COOKIE_NAME, token, csrfCookieOptions())
}

export function clearCsrfCookie(response) {
  response.clearCookie(env.CSRF_COOKIE_NAME, {
    ...csrfCookieOptions(),
    maxAge: undefined,
  })
}
