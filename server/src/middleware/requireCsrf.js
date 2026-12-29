import { env } from '../config/env.js'
import { verifyCsrfToken } from '../services/csrfService.js'
import { HttpError } from '../utils/httpError.js'

export function requireCsrf(req, _res, next) {
  const cookieToken = req.cookies[env.CSRF_COOKIE_NAME]
  const headerToken = req.get(env.CSRF_HEADER_NAME)

  if (
    !cookieToken ||
    !headerToken ||
    cookieToken !== headerToken ||
    !verifyCsrfToken(cookieToken, {
      sessionVersion: req.user?.authSessionVersion ?? null,
      maxAgeMs: env.CSRF_TOKEN_TTL_MS,
    })
  ) {
    next(new HttpError(403, 'Invalid CSRF token'))
    return
  }

  next()
}
