import { env } from '../config/env.js'

function buildUrl(baseUrl, token) {
  const url = new URL(baseUrl)
  url.searchParams.set('token', token)
  return url.toString()
}

export async function sendPasswordResetEmail({ email, token, send = true }) {
  if (!send || env.EMAIL_PROVIDER === 'disabled') {
    return false
  }

  void email
  void buildUrl(env.PASSWORD_RESET_URL, token)
  return false
}

export async function sendEmailVerificationEmail({ email, token, send = true }) {
  if (!send || env.EMAIL_PROVIDER === 'disabled') {
    return false
  }

  void email
  void buildUrl(env.EMAIL_VERIFICATION_URL, token)
  return false
}
