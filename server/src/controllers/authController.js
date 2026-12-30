import {
  changeUserPassword,
  loginUser,
  registerUser,
  requestEmailVerification,
  requestPasswordReset,
  revokeUserSessions,
  resetUserPassword,
  verifyUserEmail,
} from '../services/authService.js'
import {
  clearAuthCookie,
  clearCsrfCookie,
  setAuthCookie,
  setCsrfCookie,
} from '../services/cookieService.js'
import { env } from '../config/env.js'
import { createCsrfToken, getCsrfTokenExpiresAt, verifyCsrfToken } from '../services/csrfService.js'
import { issueAuthToken } from '../services/tokenService.js'
import { serializeUser } from '../utils/userSerializer.js'

function rotateCsrfToken(response, sessionVersion = null) {
  const issuedAt = Date.now()
  const token = createCsrfToken(sessionVersion, issuedAt)
  setCsrfCookie(response, token)
  return { token, expiresAt: getCsrfTokenExpiresAt(token) }
}

function setAuthenticationCookie(response, user) {
  setAuthCookie(response, issueAuthToken(user))
}

export async function register(req, res) {
  await registerUser(req.body)
  clearAuthCookie(res)
  const { token: csrfToken, expiresAt: csrfTokenExpiresAt } = rotateCsrfToken(res)

  res.status(201).json({
    success: true,
    message: 'If an account was created, sign in with your credentials',
    csrfToken,
    csrfTokenExpiresAt,
  })
}

export async function login(req, res) {
  const user = await loginUser(req.body)
  setAuthenticationCookie(res, user)
  const { token: csrfToken, expiresAt: csrfTokenExpiresAt } = rotateCsrfToken(
    res,
    user.authSessionVersion,
  )

  res.status(200).json({
    success: true,
    message: 'Login successful',
    user: serializeUser(user),
    csrfToken,
    csrfTokenExpiresAt,
  })
}

export async function logout(req, res) {
  await revokeUserSessions(req.user._id.toString())
  clearAuthCookie(res)
  clearCsrfCookie(res)

  res.status(200).json({
    success: true,
    message: 'Logout successful',
  })
}

export function getCurrentUser(req, res) {
  res.status(200).json({
    success: true,
    user: serializeUser(req.user),
  })
}

export async function changePassword(req, res) {
  const user = await changeUserPassword(req.user._id.toString(), req.body)
  setAuthenticationCookie(res, user)
  const { token: csrfToken, expiresAt: csrfTokenExpiresAt } = rotateCsrfToken(
    res,
    user.authSessionVersion,
  )

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
    user: serializeUser(user),
    csrfToken,
    csrfTokenExpiresAt,
  })
}

export async function forgotPassword(req, res) {
  await requestPasswordReset(req.body.email)

  res.status(200).json({
    success: true,
    message: 'If an account exists, password reset instructions were sent',
  })
}

export async function resetPassword(req, res) {
  await resetUserPassword(req.body)
  clearAuthCookie(res)
  const { token: csrfToken, expiresAt: csrfTokenExpiresAt } = rotateCsrfToken(res)

  res.status(200).json({
    success: true,
    message: 'Password reset successfully',
    csrfToken,
    csrfTokenExpiresAt,
  })
}

export async function requestVerification(req, res) {
  await requestEmailVerification(req.user._id.toString())

  res.status(200).json({
    success: true,
    message: 'If verification is needed, instructions were sent',
  })
}

export async function verifyEmail(req, res) {
  await verifyUserEmail(req.body.token)

  res.status(200).json({
    success: true,
    message: 'Email verified successfully',
  })
}

export function getCsrfToken(req, res) {
  const sessionVersion = req.user?.authSessionVersion ?? null
  const existingToken = req.cookies[env.CSRF_COOKIE_NAME]
  const existingTokenExpiresAt = getCsrfTokenExpiresAt(existingToken)

  if (
    existingTokenExpiresAt &&
    Date.now() + 30_000 < existingTokenExpiresAt &&
    verifyCsrfToken(existingToken, { sessionVersion })
  ) {
    res.status(200).json({
      success: true,
      csrfToken: existingToken,
      csrfTokenExpiresAt: existingTokenExpiresAt,
    })
    return
  }

  const { token: csrfToken, expiresAt: csrfTokenExpiresAt } = rotateCsrfToken(res, sessionVersion)

  res.status(200).json({
    success: true,
    csrfToken,
    csrfTokenExpiresAt,
  })
}
