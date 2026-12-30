import { env } from '../config/env.js'
import User from '../models/User.js'
import { HttpError } from '../utils/httpError.js'
import { createRandomToken, hashToken } from '../utils/token.js'
import { sendEmailVerificationEmail, sendPasswordResetEmail } from './emailService.js'
import { isTrustedProfileMediaUrl } from './profileMediaService.js'
import { hashPassword, verifyPassword } from './passwordService.js'

const dummyPasswordHashPromise = hashPassword('DummyPasswordForTiming!123')

function isDuplicateKeyError(error) {
  return error?.code === 11000
}

function normalizeIdentifier(identifier) {
  return identifier.trim().toLowerCase()
}

function tokenExpiresAt(ttlMs) {
  return new Date(Date.now() + ttlMs)
}

async function waitForMinimumElapsed(startedAt, minimumMs) {
  const remainingMs = minimumMs - (Date.now() - startedAt)

  if (remainingMs > 0) {
    await new Promise((resolve) => {
      setTimeout(resolve, remainingMs)
    })
  }
}

export async function registerUser(input) {
  const startedAt = Date.now()
  const passwordHash = await hashPassword(input.password)
  const dummyToken = createRandomToken()
  const dummyWork = Promise.all([
    hashPassword('DummyRegistrationPasswordForTiming!123'),
    User.countDocuments({ email: 'unknown-registration-dummy@example.invalid' }),
    User.updateOne(
      { email: 'unknown-registration-dummy@example.invalid' },
      { $set: { updatedAt: new Date() } },
    ),
    sendEmailVerificationEmail({
      email: 'unknown-registration-dummy@example.invalid',
      token: dummyToken,
      send: false,
    }),
  ])

  try {
    const user = await User.create({
      username: input.username,
      email: input.email,
      passwordHash,
      displayName: input.username,
      role: 'USER',
    })

    const verificationToken = createRandomToken()
    user.emailVerificationTokenHash = hashToken(verificationToken)
    user.emailVerificationExpiresAt = tokenExpiresAt(env.EMAIL_VERIFICATION_TOKEN_TTL_MS)
    await user.save()

    const emailVerificationSent = await sendEmailVerificationEmail({
      email: user.email,
      token: verificationToken,
      send: true,
    })

    await Promise.all([dummyWork, waitForMinimumElapsed(startedAt, 750)])
    return { user, emailVerificationSent }
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      await Promise.all([dummyWork, waitForMinimumElapsed(startedAt, 750)])
      return {
        user: null,
        duplicate: true,
        emailVerificationSent: false,
      }
    }

    throw error
  }
}

export async function loginUser(input) {
  const identifier = normalizeIdentifier(input.identifier)
  const query = identifier.includes('@') ? { email: identifier } : { username: identifier }

  const user = await User.findOne(query).select('+passwordHash +authSessionVersion')
  const dummyPasswordHash = await dummyPasswordHashPromise
  const passwordHash = user?.passwordHash ?? dummyPasswordHash
  const passwordMatches = await verifyPassword(passwordHash, input.password)

  if (!user || !user.isActive || !passwordMatches) {
    throw new HttpError(401, 'Invalid credentials')
  }

  if (env.REQUIRE_EMAIL_VERIFICATION && !user.isEmailVerified) {
    throw new HttpError(403, 'Email verification is required')
  }

  return user
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId)

  if (!user || !user.isActive) {
    throw new HttpError(401, 'Authentication required')
  }

  return user
}

export async function updateUserProfile(userId, input) {
  const user = await User.findById(userId)

  if (!user || !user.isActive) {
    throw new HttpError(401, 'Authentication required')
  }

  for (const field of ['avatar', 'banner']) {
    if (input[field] && !isTrustedProfileMediaUrl(input[field], userId, field)) {
      throw new HttpError(
        400,
        `${field === 'avatar' ? 'Avatar' : 'Banner'} must be a Cloudinary image uploaded to your profile`,
      )
    }
  }

  for (const [field, value] of Object.entries(input)) {
    user[field] = value ?? undefined
  }

  try {
    await user.save()
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new HttpError(409, 'Free Fire UID already exists')
    }

    throw error
  }

  return user
}

export async function changeUserPassword(userId, input) {
  const user = await User.findById(userId).select('+passwordHash +authSessionVersion')

  if (!user || !user.isActive) {
    throw new HttpError(401, 'Authentication required')
  }

  if (!(await verifyPassword(user.passwordHash, input.currentPassword))) {
    throw new HttpError(400, 'Current password is incorrect')
  }

  user.passwordHash = await hashPassword(input.newPassword)
  user.passwordChangedAt = new Date()
  user.authSessionVersion += 1
  await user.save()

  return user
}

export async function revokeUserSessions(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { authSessionVersion: 1 } },
    { returnDocument: 'after', runValidators: true },
  ).select('+authSessionVersion')

  if (!user || !user.isActive) {
    throw new HttpError(401, 'Authentication required')
  }

  return user
}

export async function requestPasswordReset(email) {
  const startedAt = Date.now()
  const user = await User.findOne({ email: email.trim().toLowerCase() })
  const dummyToken = createRandomToken()
  const dummyWork = Promise.all([
    User.countDocuments({ email: 'unknown-reset-dummy@example.invalid' }),
    hashPassword('DummyResetPasswordForTiming!123'),
    User.updateOne(
      { email: 'unknown-reset-dummy@example.invalid' },
      { $set: { updatedAt: new Date() } },
    ),
    sendPasswordResetEmail({
      email: 'unknown-reset-dummy@example.invalid',
      token: dummyToken,
      send: false,
    }),
  ])

  if (user) {
    const token = createRandomToken()
    user.passwordResetTokenHash = hashToken(token)
    user.passwordResetExpiresAt = tokenExpiresAt(env.PASSWORD_RESET_TOKEN_TTL_MS)
    await user.save()

    await sendPasswordResetEmail({ email: user.email, token, send: true })
  }

  await Promise.all([dummyWork, waitForMinimumElapsed(startedAt, 450)])

  return { message: 'If an account exists, password reset instructions were sent' }
}

export async function resetUserPassword(input) {
  const tokenHash = hashToken(input.token)
  const passwordHash = await hashPassword(input.newPassword)
  const user = await User.findOneAndUpdate(
    {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    },
    {
      $set: {
        passwordHash,
        passwordChangedAt: new Date(),
      },
      $inc: {
        authSessionVersion: 1,
      },
      $unset: {
        passwordResetTokenHash: 1,
        passwordResetExpiresAt: 1,
      },
    },
    {
      returnDocument: 'after',
      runValidators: true,
    },
  )

  if (!user) {
    throw new HttpError(400, 'Invalid or expired reset token')
  }

  return { message: 'Password reset successfully' }
}

export async function requestEmailVerification(userId) {
  const user = await User.findById(userId)

  if (!user || !user.isActive) {
    throw new HttpError(401, 'Authentication required')
  }

  if (!user.isEmailVerified) {
    const token = createRandomToken()
    user.emailVerificationTokenHash = hashToken(token)
    user.emailVerificationExpiresAt = tokenExpiresAt(env.EMAIL_VERIFICATION_TOKEN_TTL_MS)
    await user.save()

    await sendEmailVerificationEmail({ email: user.email, token })
  }

  return { message: 'If verification is needed, instructions were sent' }
}

export async function verifyUserEmail(token) {
  const tokenHash = hashToken(token)
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash')

  if (!user) {
    throw new HttpError(400, 'Invalid or expired verification token')
  }

  user.isEmailVerified = true
  user.emailVerificationTokenHash = undefined
  user.emailVerificationExpiresAt = undefined
  await user.save()

  return { message: 'Email verified successfully' }
}
