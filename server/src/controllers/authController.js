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
import { createCsrfToken } from '../services/csrfService.js'
import { issueAuthToken } from '../services/tokenService.js'
import { serializeUser } from '../utils/userSerializer.js'

function rotateCsrfToken(response, sessionVersion = null) {
  const token = createCsrfToken(sessionVersion)
  setCsrfCookie(response, token)
  return token
}

function setAuthenticationCookie(response, user) {
  setAuthCookie(response, issueAuthToken(user))
}

export async function register(req, res) {
  const { user, duplicate } = await registerUser(req.body)

  if (duplicate) {
    const dummySubject = randomBytes(12).toString('hex')
    setAuthenticationCookie(res, {
      _id: { toString: () => dummySubject },
      authSessionVersion: 0,
    })
    const csrfToken = rotateCsrfToken(res, 0)

    res.status(201).json({
      success: true,
      message: 'If account was created, sign in with your credentials',
      csrfToken,
    })
    return
  }

  setAuthenticationCookie(res, user)
  const csrfToken = rotateCsrfToken(res, user.authSessionVersion)

  res.status(201).json({
    success: true,
    message: 'If account was created, sign in with your credentials',
    csrfToken,
  })
}

export async function login(req, res) {
  const user = await loginUser(req.body)
  setAuthenticationCookie(res, user)
  const csrfToken = rotateCsrfToken(res, user.authSessionVersion)

  res.status(200).json({
    success: true,
    message: 'Login successful',
    user: serializeUser(user),
    csrfToken,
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
  const csrfToken = rotateCsrfToken(res, user.authSessionVersion)

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
    user: serializeUser(user),
    csrfToken,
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
  const csrfToken = rotateCsrfToken(res)

  res.status(200).json({
    success: true,
    message: 'Password reset successfully',
    csrfToken,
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

export function getCsrfToken(_req, res) {
  const csrfToken = rotateCsrfToken(res)

  res.status(200).json({
    success: true,
    csrfToken,
  })
}
import { randomBytes } from 'node:crypto'
