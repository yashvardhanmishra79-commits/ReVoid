import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import jwt from 'jsonwebtoken'

process.env.NODE_ENV = 'test'
process.env.PORT = '4400'
process.env.MONGO_URI = `mongodb://127.0.0.1:27017/revoid_m2_test_${process.pid}`
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.TRUST_PROXY = 'false'
process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters'
process.env.CSRF_SECRET = 'test-csrf-secret-at-least-32-characters'
process.env.AUTH_COOKIE_SECURE = 'false'
process.env.CSRF_COOKIE_SECURE = 'false'
process.env.AUTH_COOKIE_SAME_SITE = 'lax'
process.env.CSRF_COOKIE_SAME_SITE = 'lax'
process.env.REQUIRE_EMAIL_VERIFICATION = 'true'
process.env.CLOUDINARY_CLOUD_NAME = 'revoidtest'
process.env.CLOUDINARY_API_KEY = 'test-cloudinary-key'
process.env.CLOUDINARY_API_SECRET = 'test-cloudinary-secret'
process.env.CLOUDINARY_AVATAR_UPLOAD_PRESET = 'avatar_signed'
process.env.CLOUDINARY_BANNER_UPLOAD_PRESET = 'banner_signed'

const { default: app } = await import('../app.js')
const { default: User } = await import('../models/User.js')
const { connectDatabase, disconnectDatabase } = await import('../config/database.js')
const { env } = await import('../config/env.js')
const { hashPassword } = await import('../services/passwordService.js')
const { verifyPassword } = await import('../services/passwordService.js')
const { issueAuthToken } = await import('../services/tokenService.js')
const { verifyAuthToken } = await import('../services/tokenService.js')
const { requireRole } = await import('../middleware/requireRole.js')
const { hashToken } = await import('../utils/token.js')
const { createCsrfToken } = await import('../services/csrfService.js')
const { verifyCsrfToken } = await import('../services/csrfService.js')

let server
let baseUrl

function parseSetCookies(response) {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean)

  return setCookies.map((cookie) => cookie.split(';', 1)[0])
}

function updateCookieJar(jar, response) {
  for (const cookie of parseSetCookies(response)) {
    const separator = cookie.indexOf('=')
    const name = cookie.slice(0, separator)
    const value = cookie.slice(separator + 1)

    if (value) {
      jar.set(name, value)
    } else {
      jar.delete(name)
    }
  }
}

function cookieHeader(jar) {
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ')
}

async function request(jar, path, { method = 'GET', body, csrfToken } = {}) {
  const headers = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (csrfToken) {
    headers[env.CSRF_HEADER_NAME] = csrfToken
  }

  const cookies = cookieHeader(jar)

  if (cookies) {
    headers.Cookie = cookies
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  updateCookieJar(jar, response)
  return response
}

async function getCsrfToken(jar) {
  const response = await request(jar, '/api/v1/auth/csrf')
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(Number.isFinite(body.csrfTokenExpiresAt), true)
  return body.csrfToken
}

async function registerUser(jar, input) {
  const csrfToken = await getCsrfToken(jar)
  return request(jar, '/api/v1/auth/register', {
    method: 'POST',
    body: input,
    csrfToken,
  })
}

async function loginUser(jar, identifier, password) {
  const csrfToken = await getCsrfToken(jar)
  return request(jar, '/api/v1/auth/login', {
    method: 'POST',
    body: { identifier, password },
    csrfToken,
  })
}

before(async () => {
  await connectDatabase()
  await User.deleteMany({})

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })

  const address = server.address()
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })

  await User.deleteMany({})
  await disconnectDatabase()
})

test('registration succeeds and prevents public role escalation', async () => {
  const jar = new Map()
  const response = await registerUser(jar, {
    username: 'new_player',
    email: 'new.player@example.com',
    password: 'StrongPassword123!',
    confirmPassword: 'StrongPassword123!',
  })

  const body = await response.json()

  assert.equal(response.status, 201)
  assert.equal(body.user, undefined)
  assert.equal(body.accountCreated, undefined)
  assert.equal(body.csrfToken !== undefined, true)
  assert.equal(jar.has(env.AUTH_COOKIE_NAME), false)

  const escalationJar = new Map()
  const escalationToken = await getCsrfToken(escalationJar)
  const escalationResponse = await request(escalationJar, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      username: 'bad_admin',
      email: 'bad.admin@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
      role: 'SUPER_ADMIN',
    },
    csrfToken: escalationToken,
  })

  assert.equal(escalationResponse.status, 400)
})

test('authentication errors clear existing auth cookie', async () => {
  const jar = new Map()
  const csrfToken = await getCsrfToken(jar)
  jar.set(env.AUTH_COOKIE_NAME, 'existing-invalid-token')
  const loginResponse = await request(jar, '/api/v1/auth/login', {
    method: 'POST',
    body: { identifier: 'unknown_player', password: 'WrongPassword123!' },
    csrfToken,
  })
  assert.equal(loginResponse.status, 401)
  assert.equal(jar.has(env.AUTH_COOKIE_NAME), false)

  const registerJar = new Map()
  const registerCsrf = await getCsrfToken(registerJar)
  registerJar.set(env.AUTH_COOKIE_NAME, 'existing-invalid-token')
  const registerResponse = await request(registerJar, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      username: 'invalid',
      email: 'not-an-email',
      password: 'weak',
      confirmPassword: 'weak',
    },
    csrfToken: registerCsrf,
  })
  assert.equal(registerResponse.status, 400)
  assert.equal(registerJar.has(env.AUTH_COOKIE_NAME), false)
})

test('registration rejects duplicates, invalid input and password mismatch', async () => {
  const duplicateEmailJar = new Map()
  const duplicateEmailToken = await getCsrfToken(duplicateEmailJar)
  const duplicateEmailResponse = await request(duplicateEmailJar, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      username: 'other_player',
      email: 'new.player@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    },
    csrfToken: duplicateEmailToken,
  })
  assert.equal(duplicateEmailResponse.status, 201)
  const duplicateEmailBody = await duplicateEmailResponse.json()
  assert.deepEqual(Object.keys(duplicateEmailBody).sort(), [
    'csrfToken',
    'csrfTokenExpiresAt',
    'message',
    'success',
  ])
  assert.equal(
    duplicateEmailBody.message,
    'If an account was created, sign in with your credentials',
  )
  assert.equal(duplicateEmailJar.has(env.AUTH_COOKIE_NAME), false)

  const duplicateUsernameJar = new Map()
  const duplicateUsernameToken = await getCsrfToken(duplicateUsernameJar)
  const duplicateUsernameResponse = await request(duplicateUsernameJar, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      username: 'new_player',
      email: 'other.player@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    },
    csrfToken: duplicateUsernameToken,
  })
  assert.equal(duplicateUsernameResponse.status, 201)
  const duplicateUsernameBody = await duplicateUsernameResponse.json()
  assert.deepEqual(Object.keys(duplicateUsernameBody).sort(), [
    'csrfToken',
    'csrfTokenExpiresAt',
    'message',
    'success',
  ])
  assert.equal(
    duplicateUsernameBody.message,
    'If an account was created, sign in with your credentials',
  )
  assert.equal(duplicateUsernameJar.has(env.AUTH_COOKIE_NAME), false)

  const invalidEmailJar = new Map()
  const invalidEmailToken = await getCsrfToken(invalidEmailJar)
  const invalidEmailResponse = await request(invalidEmailJar, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      username: 'invalid_player',
      email: 'not-an-email',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    },
    csrfToken: invalidEmailToken,
  })
  assert.equal(invalidEmailResponse.status, 400)

  const weakJar = new Map()
  const weakToken = await getCsrfToken(weakJar)
  const weakResponse = await request(weakJar, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      username: 'weak_player',
      email: 'weak.player@example.com',
      password: 'weak',
      confirmPassword: 'weak',
    },
    csrfToken: weakToken,
  })
  assert.equal(weakResponse.status, 400)

  const mismatchJar = new Map()
  const mismatchToken = await getCsrfToken(mismatchJar)
  const mismatchResponse = await request(mismatchJar, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      username: 'mismatch_player',
      email: 'mismatch.player@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'DifferentPassword123!',
    },
    csrfToken: mismatchToken,
  })
  assert.equal(mismatchResponse.status, 400)
})

test('login succeeds and rejects invalid, unknown and inactive accounts', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  await User.create({
    username: 'login_player',
    email: 'login.player@example.com',
    passwordHash,
    displayName: 'Login Player',
    isEmailVerified: true,
  })
  await User.create({
    username: 'inactive_player',
    email: 'inactive.player@example.com',
    passwordHash,
    displayName: 'Inactive Player',
    isEmailVerified: true,
    isActive: false,
  })

  const successJar = new Map()
  const successResponse = await loginUser(successJar, 'login_player', 'StrongPassword123!')
  assert.equal(successResponse.status, 200)
  assert.ok(successJar.has(env.AUTH_COOKIE_NAME))

  const invalidJar = new Map()
  const invalidResponse = await loginUser(invalidJar, 'login_player', 'WrongPassword123!')
  assert.equal(invalidResponse.status, 401)
  const invalidBody = await invalidResponse.json()

  const unknownJar = new Map()
  const unknownResponse = await loginUser(unknownJar, 'unknown_player', 'StrongPassword123!')
  assert.equal(unknownResponse.status, 401)
  const unknownBody = await unknownResponse.json()

  const inactiveJar = new Map()
  const inactiveResponse = await loginUser(inactiveJar, 'inactive_player', 'StrongPassword123!')
  assert.equal(inactiveResponse.status, 401)
  const inactiveBody = await inactiveResponse.json()

  assert.deepEqual(invalidBody, unknownBody)
  assert.deepEqual(invalidBody, inactiveBody)
})

test('auth me handles valid, missing, invalid, expired and inactive sessions', async () => {
  const user = await User.findOne({ username: 'login_player' }).select('+authSessionVersion')
  const validJar = new Map()
  validJar.set(env.AUTH_COOKIE_NAME, issueAuthToken(user))
  const validResponse = await request(validJar, '/api/v1/auth/me')
  assert.equal(validResponse.status, 200)
  const validBody = await validResponse.json()
  assert.equal(validBody.user.passwordHash, undefined)
  assert.equal(validBody.user.authSessionVersion, undefined)
  assert.equal(validBody.user.emailVerificationTokenHash, undefined)
  assert.equal(validBody.user.passwordResetTokenHash, undefined)

  const missingResponse = await request(new Map(), '/api/v1/auth/me')
  assert.equal(missingResponse.status, 401)

  const invalidJar = new Map()
  invalidJar.set(env.AUTH_COOKIE_NAME, 'invalid-token')
  const invalidResponse = await request(invalidJar, '/api/v1/auth/me')
  assert.equal(invalidResponse.status, 401)

  const expiredToken = jwt.sign(
    {
      tokenVersion: user.authSessionVersion,
    },
    env.JWT_SECRET,
    {
      subject: user._id.toString(),
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      expiresIn: -1,
      algorithm: 'HS256',
    },
  )
  const expiredJar = new Map()
  expiredJar.set(env.AUTH_COOKIE_NAME, expiredToken)
  const expiredResponse = await request(expiredJar, '/api/v1/auth/me')
  assert.equal(expiredResponse.status, 401)

  const inactiveUser = await User.findOne({ username: 'inactive_player' }).select(
    '+authSessionVersion',
  )
  const inactiveJar = new Map()
  inactiveJar.set(env.AUTH_COOKIE_NAME, issueAuthToken(inactiveUser))
  const inactiveResponse = await request(inactiveJar, '/api/v1/auth/me')
  assert.equal(inactiveResponse.status, 403)
})

test('logout clears the authentication and CSRF cookies', async () => {
  const jar = new Map()
  const loginResponse = await loginUser(jar, 'login_player', 'StrongPassword123!')
  assert.equal(loginResponse.status, 200)
  const copiedAuthCookie = jar.get(env.AUTH_COOKIE_NAME)
  const csrfToken = await getCsrfToken(jar)
  const logoutResponse = await request(jar, '/api/v1/auth/logout', {
    method: 'POST',
    csrfToken,
  })

  assert.equal(logoutResponse.status, 200)
  assert.equal(jar.has(env.AUTH_COOKIE_NAME), false)
  assert.equal(jar.has(env.CSRF_COOKIE_NAME), false)

  const copiedJar = new Map([[env.AUTH_COOKIE_NAME, copiedAuthCookie]])
  const copiedResponse = await request(copiedJar, '/api/v1/auth/me')
  assert.equal(copiedResponse.status, 401)
})

test('profile update validates UID and prevents protected field changes', async () => {
  const jar = new Map()
  const loginResponse = await loginUser(jar, 'login_player', 'StrongPassword123!')
  assert.equal(loginResponse.status, 200)
  const csrfToken = await getCsrfToken(jar)

  const updateResponse = await request(jar, '/api/v1/users/me', {
    method: 'PATCH',
    body: {
      displayName: 'Updated Player',
      ign: 'UpdatedIGN',
      freeFireUid: '123456789012',
      avatar: `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME || 'revoidtest'}/image/upload/v123/players/${(await User.findOne({ username: 'login_player' }))._id}/avatar.png`,
      bio: 'Competitive player',
    },
    csrfToken,
  })
  assert.equal(updateResponse.status, 200)

  const untrustedMediaResponse = await request(jar, '/api/v1/users/me', {
    method: 'PATCH',
    body: { avatar: 'https://attacker.example/avatar.png' },
    csrfToken,
  })
  assert.equal(untrustedMediaResponse.status, 400)

  const invalidUidResponse = await request(jar, '/api/v1/users/me', {
    method: 'PATCH',
    body: { freeFireUid: '123' },
    csrfToken,
  })
  assert.equal(invalidUidResponse.status, 400)

  const duplicateUidUser = await User.create({
    username: 'duplicate_uid',
    email: 'duplicate.uid@example.com',
    passwordHash: await hashPassword('StrongPassword123!'),
    displayName: 'Duplicate UID',
    freeFireUid: '987654321098',
  })
  assert.ok(duplicateUidUser)

  const duplicateUidResponse = await request(jar, '/api/v1/users/me', {
    method: 'PATCH',
    body: { freeFireUid: '987654321098' },
    csrfToken,
  })
  assert.equal(duplicateUidResponse.status, 409)

  const protectedResponse = await request(jar, '/api/v1/users/me', {
    method: 'PATCH',
    body: { role: 'SUPER_ADMIN', email: 'attacker@example.com' },
    csrfToken,
  })
  assert.equal(protectedResponse.status, 400)

  const unauthorizedJar = new Map()
  const unauthorizedCsrf = await getCsrfToken(unauthorizedJar)
  const unauthorizedResponse = await request(unauthorizedJar, '/api/v1/users/me', {
    method: 'PATCH',
    body: { displayName: 'Unauthorized' },
    csrfToken: unauthorizedCsrf,
  })
  assert.equal(unauthorizedResponse.status, 401)
})

test('email verification policy blocks unverified existing JWTs', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  const unverifiedUser = await User.create({
    username: 'unverified_player',
    email: 'unverified.player@example.com',
    passwordHash,
    displayName: 'Unverified Player',
    isEmailVerified: false,
  })
  const registrationJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(unverifiedUser)]])

  const meResponse = await request(registrationJar, '/api/v1/auth/me')
  assert.equal(meResponse.status, 200)

  const verificationCsrf = await getCsrfToken(registrationJar)
  const verificationResponse = await request(
    registrationJar,
    '/api/v1/auth/email-verification/request',
    {
      method: 'POST',
      csrfToken: verificationCsrf,
    },
  )
  assert.equal(verificationResponse.status, 200)

  const profileCsrf = await getCsrfToken(registrationJar)
  const profileResponse = await request(registrationJar, '/api/v1/users/me', {
    method: 'PATCH',
    body: { displayName: 'Unverified Player' },
    csrfToken: profileCsrf,
  })
  assert.equal(profileResponse.status, 403)
})

test('password change succeeds and invalidates existing sessions', async () => {
  const jar = new Map()
  const loginResponse = await loginUser(jar, 'login_player', 'StrongPassword123!')
  assert.equal(loginResponse.status, 200)
  const oldAuthCookie = jar.get(env.AUTH_COOKIE_NAME)
  const csrfToken = await getCsrfToken(jar)

  const changeResponse = await request(jar, '/api/v1/auth/change-password', {
    method: 'PATCH',
    body: {
      currentPassword: 'StrongPassword123!',
      newPassword: 'NewStrongPassword123!',
      confirmNewPassword: 'NewStrongPassword123!',
    },
    csrfToken,
  })
  assert.equal(changeResponse.status, 200)

  const incorrectCurrentJar = new Map()
  const incorrectCurrentLogin = await loginUser(
    incorrectCurrentJar,
    'login_player',
    'NewStrongPassword123!',
  )
  assert.equal(incorrectCurrentLogin.status, 200)
  const incorrectCurrentCsrf = await getCsrfToken(incorrectCurrentJar)
  const incorrectCurrentResponse = await request(
    incorrectCurrentJar,
    '/api/v1/auth/change-password',
    {
      method: 'PATCH',
      body: {
        currentPassword: 'WrongPassword123!',
        newPassword: 'AnotherStrongPassword123!',
        confirmNewPassword: 'AnotherStrongPassword123!',
      },
      csrfToken: incorrectCurrentCsrf,
    },
  )
  assert.equal(incorrectCurrentResponse.status, 400)

  const oldJar = new Map([[env.AUTH_COOKIE_NAME, oldAuthCookie]])
  const oldSessionResponse = await request(oldJar, '/api/v1/auth/me')
  assert.equal(oldSessionResponse.status, 401)

  const incorrectJar = new Map()
  const incorrectLogin = await loginUser(incorrectJar, 'login_player', 'StrongPassword123!')
  assert.equal(incorrectLogin.status, 401)

  const newLoginJar = new Map()
  const newLogin = await loginUser(newLoginJar, 'login_player', 'NewStrongPassword123!')
  assert.equal(newLogin.status, 200)
})

test('password reset rejects invalid, expired and reused tokens', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  const resetUser = await User.create({
    username: 'reset_player',
    email: 'reset.player@example.com',
    passwordHash,
    displayName: 'Reset Player',
    isEmailVerified: true,
  })
  const validToken = 'valid-reset-token-' + 'a'.repeat(32)
  resetUser.passwordResetTokenHash = hashToken(validToken)
  resetUser.passwordResetExpiresAt = new Date(Date.now() + 60_000)
  await resetUser.save()

  const jar = new Map()
  const csrfToken = await getCsrfToken(jar)
  const resetResponse = await request(jar, '/api/v1/auth/reset-password', {
    method: 'POST',
    body: {
      token: validToken,
      newPassword: 'ResetStrongPassword123!',
      confirmNewPassword: 'ResetStrongPassword123!',
    },
    csrfToken,
  })
  assert.equal(resetResponse.status, 200)

  const reuseJar = new Map()
  const reuseCsrf = await getCsrfToken(reuseJar)
  const reuseResponse = await request(reuseJar, '/api/v1/auth/reset-password', {
    method: 'POST',
    body: {
      token: validToken,
      newPassword: 'AnotherStrongPassword123!',
      confirmNewPassword: 'AnotherStrongPassword123!',
    },
    csrfToken: reuseCsrf,
  })
  assert.equal(reuseResponse.status, 400)

  const invalidJar = new Map()
  const invalidCsrf = await getCsrfToken(invalidJar)
  const invalidResponse = await request(invalidJar, '/api/v1/auth/reset-password', {
    method: 'POST',
    body: {
      token: 'invalid-reset-token-' + 'z'.repeat(32),
      newPassword: 'InvalidStrongPassword123!',
      confirmNewPassword: 'InvalidStrongPassword123!',
    },
    csrfToken: invalidCsrf,
  })
  assert.equal(invalidResponse.status, 400)

  const expiredToken = 'expired-reset-token-' + 'b'.repeat(32)
  const expiredUser = await User.create({
    username: 'expired_reset',
    email: 'expired.reset@example.com',
    passwordHash,
    displayName: 'Expired Reset',
  })
  expiredUser.passwordResetTokenHash = hashToken(expiredToken)
  expiredUser.passwordResetExpiresAt = new Date(Date.now() - 60_000)
  await expiredUser.save()

  const expiredJar = new Map()
  const expiredCsrf = await getCsrfToken(expiredJar)
  const expiredResponse = await request(expiredJar, '/api/v1/auth/reset-password', {
    method: 'POST',
    body: {
      token: expiredToken,
      newPassword: 'ExpiredStrongPassword123!',
      confirmNewPassword: 'ExpiredStrongPassword123!',
    },
    csrfToken: expiredCsrf,
  })
  assert.equal(expiredResponse.status, 400)
})

test('simultaneous reset requests consume a token only once', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  const resetUser = await User.create({
    username: 'concurrent_reset',
    email: 'concurrent.reset@example.com',
    passwordHash,
    displayName: 'Concurrent Reset',
  })
  const token = 'concurrent-reset-token-' + 'e'.repeat(32)
  resetUser.passwordResetTokenHash = hashToken(token)
  resetUser.passwordResetExpiresAt = new Date(Date.now() + 60_000)
  await resetUser.save()

  const jarA = new Map()
  const jarB = new Map()
  const csrfA = await getCsrfToken(jarA)
  const csrfB = await getCsrfToken(jarB)

  const [responseA, responseB] = await Promise.all([
    request(jarA, '/api/v1/auth/reset-password', {
      method: 'POST',
      body: {
        token,
        newPassword: 'ConcurrentStrongPassword123!',
        confirmNewPassword: 'ConcurrentStrongPassword123!',
      },
      csrfToken: csrfA,
    }),
    request(jarB, '/api/v1/auth/reset-password', {
      method: 'POST',
      body: {
        token,
        newPassword: 'ConcurrentStrongPassword456!',
        confirmNewPassword: 'ConcurrentStrongPassword456!',
      },
      csrfToken: csrfB,
    }),
  ])

  assert.deepEqual([responseA.status, responseB.status].sort(), [200, 400])
})

test('CSRF rejects missing, incorrect and expired tokens', async () => {
  const jar = new Map()
  const validToken = await getCsrfToken(jar)

  const missingResponse = await request(jar, '/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email: 'csrf-missing@example.com' },
  })
  assert.equal(missingResponse.status, 403)

  const incorrectResponse = await request(jar, '/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email: 'csrf-incorrect@example.com' },
    csrfToken: 'incorrect',
  })
  assert.equal(incorrectResponse.status, 403)

  const signatureJar = new Map()
  const signatureToken = await getCsrfToken(signatureJar)
  const signatureParts = signatureToken.split('.')
  const firstSignatureCharacter = signatureParts[3][0]
  signatureParts[3] = (firstSignatureCharacter === 'A' ? 'B' : 'A') + signatureParts[3].slice(1)
  const corruptedToken = signatureParts.join('.')
  const signatureResponse = await request(signatureJar, '/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email: 'csrf-signature@example.com' },
    csrfToken: corruptedToken,
  })
  assert.equal(signatureResponse.status, 403)

  const expiredToken = createCsrfToken(null, Date.now() - 2 * 3_600_000)
  const expiredJar = new Map([[env.CSRF_COOKIE_NAME, expiredToken]])
  const expiredResponse = await request(expiredJar, '/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email: 'csrf-expired@example.com' },
    csrfToken: expiredToken,
  })
  assert.equal(expiredResponse.status, 403)

  const refreshedResponse = await request(expiredJar, '/api/v1/auth/csrf')
  const refreshedBody = await refreshedResponse.json()
  assert.equal(refreshedResponse.status, 200)
  assert.notEqual(refreshedBody.csrfToken, expiredToken)
  assert.equal(refreshedBody.csrfToken, expiredJar.get(env.CSRF_COOKIE_NAME))
  assert.equal(verifyCsrfToken(refreshedBody.csrfToken), true)
  assert.ok(refreshedBody.csrfTokenExpiresAt > Date.now())

  assert.ok(validToken)
})

test('CSRF token endpoint returns session-bound tokens after authentication', async () => {
  const user = await User.create({
    username: 'csrf_session_player',
    email: 'csrf.session.player@example.com',
    passwordHash: await hashPassword('StrongPassword123!'),
    displayName: 'CSRF Session Player',
    isEmailVerified: true,
  })
  const jar = new Map()
  const loginResponse = await loginUser(jar, user.email, 'StrongPassword123!')
  assert.equal(loginResponse.status, 200)

  const csrfResponse = await request(jar, '/api/v1/auth/csrf')
  const csrfBody = await csrfResponse.json()
  assert.equal(csrfResponse.status, 200)
  assert.equal(csrfBody.csrfToken, jar.get(env.CSRF_COOKIE_NAME))
  assert.equal(
    verifyCsrfToken(csrfBody.csrfToken, { sessionVersion: user.authSessionVersion }),
    true,
  )
  assert.ok(csrfBody.csrfTokenExpiresAt > Date.now())

  const profileResponse = await request(jar, '/api/v1/users/me', {
    method: 'PATCH',
    body: { displayName: 'CSRF Session Player Updated' },
    csrfToken: csrfBody.csrfToken,
  })
  assert.equal(profileResponse.status, 200)
})

test('repeated login and logout cycles each receive a matching CSRF token', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  const user = await User.create({
    username: 'csrf_cycle_player',
    email: 'csrf.cycle.player@example.com',
    passwordHash,
    displayName: 'CSRF Cycle Player',
    isEmailVerified: true,
  })
  const jar = new Map()

  for (let cycle = 0; cycle < 2; cycle += 1) {
    const loginResponse = await loginUser(jar, user.email, 'StrongPassword123!')
    assert.equal(loginResponse.status, 200)
    const csrfToken = await getCsrfToken(jar)
    const logoutResponse = await request(jar, '/api/v1/auth/logout', {
      method: 'POST',
      csrfToken,
    })
    assert.equal(logoutResponse.status, 200)
    assert.equal(jar.has(env.AUTH_COOKIE_NAME), false)
    assert.equal(jar.has(env.CSRF_COOKIE_NAME), false)
  }
})

test('email verification rejects invalid, expired and reused tokens', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  const user = await User.create({
    username: 'verify_player',
    email: 'verify.player@example.com',
    passwordHash,
    displayName: 'Verify Player',
  })
  const token = 'valid-verification-token-' + 'c'.repeat(32)
  user.emailVerificationTokenHash = hashToken(token)
  user.emailVerificationExpiresAt = new Date(Date.now() + 60_000)
  await user.save()

  const jar = new Map()
  const csrfToken = await getCsrfToken(jar)
  const verifyResponse = await request(jar, '/api/v1/auth/verify-email', {
    method: 'POST',
    body: { token },
    csrfToken,
  })
  assert.equal(verifyResponse.status, 200)

  const reuseJar = new Map()
  const reuseCsrf = await getCsrfToken(reuseJar)
  const reuseResponse = await request(reuseJar, '/api/v1/auth/verify-email', {
    method: 'POST',
    body: { token },
    csrfToken: reuseCsrf,
  })
  assert.equal(reuseResponse.status, 400)

  const invalidJar = new Map()
  const invalidCsrf = await getCsrfToken(invalidJar)
  const invalidResponse = await request(invalidJar, '/api/v1/auth/verify-email', {
    method: 'POST',
    body: { token: 'invalid-verification-token-' + 'z'.repeat(32) },
    csrfToken: invalidCsrf,
  })
  assert.equal(invalidResponse.status, 400)

  const expiredToken = 'expired-verification-token-' + 'd'.repeat(32)
  const expiredUser = await User.create({
    username: 'expired_verify',
    email: 'expired.verify@example.com',
    passwordHash,
    displayName: 'Expired Verify',
  })
  expiredUser.emailVerificationTokenHash = hashToken(expiredToken)
  expiredUser.emailVerificationExpiresAt = new Date(Date.now() - 60_000)
  await expiredUser.save()

  const expiredJar = new Map()
  const expiredCsrf = await getCsrfToken(expiredJar)
  const expiredResponse = await request(expiredJar, '/api/v1/auth/verify-email', {
    method: 'POST',
    body: { token: expiredToken },
    csrfToken: expiredCsrf,
  })
  assert.equal(expiredResponse.status, 400)
})

test('role middleware prevents USER access and allows SUPER_ADMIN', () => {
  const superAdminOnly = requireRole('SUPER_ADMIN')
  let nextCalled = false
  let error

  superAdminOnly({ user: { role: 'USER' } }, {}, (result) => {
    error = result
    nextCalled = true
  })

  assert.equal(error.statusCode, 403)
  assert.equal(nextCalled, true)

  nextCalled = false
  error = undefined
  superAdminOnly({ user: { role: 'SUPER_ADMIN' } }, {}, (result) => {
    error = result
    nextCalled = true
  })
  assert.equal(error, undefined)
  assert.equal(nextCalled, true)
})

test('admin endpoint requires database SUPER_ADMIN role', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  await User.create({
    username: 'super_admin_test',
    email: 'super.admin.test@example.com',
    passwordHash,
    displayName: 'Super Admin Test',
    role: 'SUPER_ADMIN',
    isEmailVerified: true,
  })
  const createdAdmin = await User.findOne({ username: 'super_admin_test' }).select('+passwordHash')
  assert.ok(createdAdmin)
  assert.equal(createdAdmin.isEmailVerified, true)
  assert.equal(createdAdmin.isActive, true)
  assert.equal(createdAdmin.role, 'SUPER_ADMIN')
  assert.equal(await verifyPassword(createdAdmin.passwordHash, 'StrongPassword123!'), true)
  await User.create({
    username: 'ordinary_admin_test',
    email: 'ordinary.admin.test@example.com',
    passwordHash,
    displayName: 'Ordinary Admin Test',
    role: 'USER',
    isEmailVerified: true,
  })

  const userJar = new Map()
  const userLogin = await loginUser(userJar, 'ordinary_admin_test', 'StrongPassword123!')
  assert.equal(userLogin.status, 200)
  const userResponse = await request(userJar, '/api/v1/admin/me')
  assert.equal(userResponse.status, 403)

  const adminJar = new Map()
  const adminLogin = await loginUser(adminJar, 'super_admin_test', 'StrongPassword123!')
  const adminLoginBody = await adminLogin.json()
  assert.equal(adminLogin.status, 200, JSON.stringify(adminLoginBody))
  assert.equal(adminJar.has(env.AUTH_COOKIE_NAME), true)
  const adminUser = await User.findOne({ username: 'super_admin_test' }).select(
    '+authSessionVersion',
  )
  const adminPayload = verifyAuthToken(adminJar.get(env.AUTH_COOKIE_NAME))
  assert.equal(adminPayload.tokenVersion, adminUser.authSessionVersion)
  assert.equal(adminPayload.sub, adminUser._id.toString())
  const meResponse = await request(adminJar, '/api/v1/auth/me')
  assert.equal(meResponse.status, 200)
  const adminResponse = await request(adminJar, '/api/v1/admin/me')
  assert.equal(adminResponse.status, 200)
  const adminBody = await adminResponse.json()
  assert.equal(adminBody.user.role, 'SUPER_ADMIN')
})

test('forgot password and verification requests return generic responses', async () => {
  const knownPasswordHash = await hashPassword('StrongPassword123!')
  await User.create({
    username: 'known_forgot',
    email: 'known.forgot@example.com',
    passwordHash: knownPasswordHash,
    displayName: 'Known Forgot',
  })

  const forgotJar = new Map()
  const forgotCsrf = await getCsrfToken(forgotJar)
  const forgotResponse = await request(forgotJar, '/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email: 'unknown.player@example.com' },
    csrfToken: forgotCsrf,
  })
  assert.equal(forgotResponse.status, 200)
  const forgotBody = await forgotResponse.json()

  const knownForgotJar = new Map()
  const knownForgotCsrf = await getCsrfToken(knownForgotJar)
  const knownForgotResponse = await request(knownForgotJar, '/api/v1/auth/forgot-password', {
    method: 'POST',
    body: { email: 'known.forgot@example.com' },
    csrfToken: knownForgotCsrf,
  })
  assert.equal(knownForgotResponse.status, 200)
  const knownForgotBody = await knownForgotResponse.json()
  assert.deepEqual(Object.keys(knownForgotBody).sort(), Object.keys(forgotBody).sort())
  assert.equal(knownForgotBody.message, forgotBody.message)

  const verificationPasswordHash = await hashPassword('StrongPassword123!')
  await User.create({
    username: 'verification_login',
    email: 'verification.login@example.com',
    passwordHash: verificationPasswordHash,
    displayName: 'Verification Login',
    isEmailVerified: true,
  })
  const loginJar = new Map()
  const loginResponse = await loginUser(loginJar, 'verification_login', 'StrongPassword123!')
  assert.equal(loginResponse.status, 200)
  const verificationCsrf = await getCsrfToken(loginJar)
  const verificationResponse = await request(loginJar, '/api/v1/auth/email-verification/request', {
    method: 'POST',
    csrfToken: verificationCsrf,
  })
  assert.equal(verificationResponse.status, 200)
})

test('login rate limiter rejects excessive invalid attempts', async () => {
  const jar = new Map()
  let limited = false

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const response = await loginUser(jar, 'rate_limited_player', 'WrongPassword123!')
    if (response.status === 429) {
      limited = true
      break
    }
  }

  assert.equal(limited, true)
})
