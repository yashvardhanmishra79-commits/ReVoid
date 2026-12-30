import { env } from '../config/env.js'
import User from '../models/User.js'
import { verifyAuthToken } from '../services/tokenService.js'
import { HttpError } from '../utils/httpError.js'

async function authenticateRequest(req, _res, next, allowUnverified) {
  const token = req.cookies[env.AUTH_COOKIE_NAME]

  if (!token) {
    next(new HttpError(401, 'Authentication required'))
    return
  }

  let payload

  try {
    payload = verifyAuthToken(token)
  } catch {
    next(new HttpError(401, 'Authentication required'))
    return
  }

  try {
    const user = await User.findById(payload.sub).select('+authSessionVersion')

    if (!user) {
      next(new HttpError(401, 'Authentication required'))
      return
    }

    if (!user.isActive) {
      next(new HttpError(403, 'Account is inactive'))
      return
    }

    if (env.REQUIRE_EMAIL_VERIFICATION && !user.isEmailVerified && !allowUnverified) {
      next(new HttpError(403, 'Email verification is required'))
      return
    }

    if (payload.tokenVersion !== user.authSessionVersion) {
      next(new HttpError(401, 'Authentication required'))
      return
    }

    req.user = user
    req.auth = payload
    next()
  } catch (error) {
    next(error)
  }
}

export async function authenticate(req, res, next) {
  await authenticateRequest(req, res, next, false)
}

export async function authenticateAllowUnverified(req, res, next) {
  await authenticateRequest(req, res, next, true)
}

export async function authenticateOptional(req, _res, next) {
  const token = req.cookies[env.AUTH_COOKIE_NAME]

  if (!token) {
    next()
    return
  }

  try {
    const payload = verifyAuthToken(token)
    const user = await User.findById(payload.sub).select('+authSessionVersion')

    if (user && user.isActive && payload.tokenVersion === user.authSessionVersion) {
      req.user = user
      req.auth = payload
    }
  } catch {
    req.user = undefined
  }

  next()
}
