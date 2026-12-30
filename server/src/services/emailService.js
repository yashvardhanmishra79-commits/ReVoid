import { env } from '../config/env.js'

function buildUrl(baseUrl, token) {
  const url = new URL(baseUrl)
  url.searchParams.set('token', token)
  return url.toString()
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

async function deliverEmail({ email, subject, heading, message, actionUrl, actionLabel }) {
  if (env.EMAIL_PROVIDER === 'disabled') return false

  const safeUrl = escapeHtml(actionUrl)
  const html = [
    '<div style="font-family:Arial,sans-serif;background:#09090d;color:#f5f3ff;padding:32px">',
    '<div style="max-width:560px;margin:0 auto;border:1px solid #272733;border-radius:16px;padding:28px">',
    '<p style="color:#a78bfa;font-weight:700;letter-spacing:2px">REVOID</p>',
    '<h1 style="font-size:24px">' + escapeHtml(heading) + '</h1>',
    '<p style="color:#c4c4ce;line-height:1.6">' + escapeHtml(message) + '</p>',
    '<p style="margin:28px 0"><a href="' +
      safeUrl +
      '" style="background:#8b5cf6;color:#fff;padding:13px 20px;border-radius:9px;text-decoration:none;font-weight:700">' +
      escapeHtml(actionLabel) +
      '</a></p>',
    '<p style="color:#a1a1aa;font-size:12px">If you did not request this, you can ignore this email.</p>',
    '</div></div>',
  ].join('')

  try {
    const response = await fetch(env.EMAIL_API_URL, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.EMAIL_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [email],
        subject,
        html,
        text: heading + '\n\n' + message + '\n\n' + actionLabel + ': ' + actionUrl,
      }),
      signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
      console.error('Email provider rejected a message with status ' + response.status)
      return false
    }

    return true
  } catch {
    console.error('Email delivery failed')
    return false
  }
}

export async function sendPasswordResetEmail({ email, token }) {
  if (env.EMAIL_PROVIDER === 'disabled') return false

  return deliverEmail({
    email,
    subject: 'Reset your ReVoid password',
    heading: 'Reset your password',
    message: 'Use the secure link below to choose a new password. The link expires soon.',
    actionUrl: buildUrl(env.PASSWORD_RESET_URL, token),
    actionLabel: 'Reset password',
  })
}

export async function sendEmailVerificationEmail({ email, token }) {
  if (env.EMAIL_PROVIDER === 'disabled') return false

  return deliverEmail({
    email,
    subject: 'Verify your ReVoid email',
    heading: 'Verify your email address',
    message: 'Confirm your email address to complete your ReVoid account setup.',
    actionUrl: buildUrl(env.EMAIL_VERIFICATION_URL, token),
    actionLabel: 'Verify email',
  })
}
