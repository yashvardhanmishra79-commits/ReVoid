import { createHash } from 'node:crypto'
import { env } from '../config/env.js'

function buildUrl(baseUrl, token) {
  const url = new URL(baseUrl)
  url.searchParams.set('token', token)
  return url.toString()
}

function createIdempotencyKey(purpose, token) {
  const tokenHash = createHash('sha256').update(token).digest('hex')
  return `revoid-${purpose}-${tokenHash}`
}

async function sendWithRetry({ to, subject, html, text, purpose, token }) {
  if (env.EMAIL_PROVIDER !== 'resend' || !env.EMAIL_API_KEY) {
    return false
  }

  const endpoint = env.EMAIL_API_URL ?? 'https://api.resend.com/emails'
  const idempotencyKey = createIdempotencyKey(purpose, token)
  let lastFailure

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.EMAIL_API_KEY}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [to],
          reply_to: env.EMAIL_REPLY_TO,
          subject,
          html,
          text,
        }),
      })

      if (response.ok) {
        return true
      }

      lastFailure = response.status

      if (response.status !== 429 && response.status < 500) {
        break
      }
    } catch {
      lastFailure = 'network-error'
    }

    if (attempt < 2) {
      await new Promise((resolve) => {
        setTimeout(resolve, 250)
      })
    }
  }

  console.error(`Email delivery failed: ${lastFailure ?? 'unknown'} (${purpose})`)
  return false
}

export async function sendPasswordResetEmail({ email, token, send = true }) {
  if (!send || env.EMAIL_PROVIDER === 'disabled') {
    return false
  }

  const resetUrl = buildUrl(env.PASSWORD_RESET_URL, token)
  return sendWithRetry({
    to: email,
    subject: 'Reset your ReVoid password',
    html: `<p>Use this secure link to reset your ReVoid password:</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires soon and can be used once.</p>`,
    text: `Reset your ReVoid password: ${resetUrl}\nThis link expires soon and can be used once.`,
    purpose: 'password-reset',
    token,
  })
}

export async function sendEmailVerificationEmail({ email, token, send = true }) {
  if (!send || env.EMAIL_PROVIDER === 'disabled') {
    return false
  }

  const verificationUrl = buildUrl(env.EMAIL_VERIFICATION_URL, token)
  return sendWithRetry({
    to: email,
    subject: 'Verify your ReVoid email',
    html: `<p>Verify your ReVoid email address:</p><p><a href="${verificationUrl}">Verify email</a></p><p>This link expires soon and can be used once.</p>`,
    text: `Verify your ReVoid email: ${verificationUrl}\nThis link expires soon and can be used once.`,
    purpose: 'email-verification',
    token,
  })
}
