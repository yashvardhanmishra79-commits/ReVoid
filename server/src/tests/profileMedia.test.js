import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'

process.env.NODE_ENV = 'test'
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/revoid_profile_media_test'
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters'
process.env.CSRF_SECRET = 'test-csrf-secret-at-least-32-characters'
process.env.CLOUDINARY_CLOUD_NAME = 'revoidtest'
process.env.CLOUDINARY_API_KEY = '123456789'
process.env.CLOUDINARY_API_SECRET = 'cloudinary-test-secret'
process.env.CLOUDINARY_AVATAR_UPLOAD_PRESET = 'avatar_signed'
process.env.CLOUDINARY_BANNER_UPLOAD_PRESET = 'banner_signed'

const { createProfileMediaSignature, isTrustedProfileMediaUrl } =
  await import('../services/profileMediaService.js')
const { updateProfileSchema } = await import('../validators/userValidators.js')

test('profile image signatures are user-scoped and never expose the API secret', () => {
  const userId = '64b000000000000000000001'
  const signature = createProfileMediaSignature(userId, 'avatar')
  const payload = [
    'public_id=players/' + userId + '/avatar',
    'timestamp=' + signature.timestamp,
    'upload_preset=avatar_signed',
  ]
    .sort()
    .join('&')
  const expected = createHash('sha1')
    .update(payload + process.env.CLOUDINARY_API_SECRET)
    .digest('hex')

  assert.equal(signature.cloudName, 'revoidtest')
  assert.equal(signature.publicId, 'players/' + userId + '/avatar')
  assert.equal(signature.signature, expected)
  assert.equal(signature.uploadPreset, 'avatar_signed')
  assert.equal('apiSecret' in signature, false)
})

test('player profile restricts accent themes and requires HTTPS image URLs', () => {
  const valid = updateProfileSchema.safeParse({
    displayName: 'ReVoid Player',
    profileTheme: 'blue',
    avatar: 'https://res.cloudinary.com/revoidtest/image/upload/avatar.webp',
    banner: 'https://res.cloudinary.com/revoidtest/image/upload/banner.webp',
  })
  const invalidTheme = updateProfileSchema.safeParse({ profileTheme: 'neon-green' })
  const insecureAvatar = updateProfileSchema.safeParse({ avatar: 'http://example.com/avatar.png' })
  const foreignCloudAvatar = updateProfileSchema.safeParse({
    avatar: 'https://res.cloudinary.com/anothercloud/image/upload/avatar.webp',
  })
  const foreignHostAvatar = updateProfileSchema.safeParse({
    avatar: 'https://images.example.com/revoidtest/image/upload/avatar.webp',
  })

  assert.equal(valid.success, true)
  assert.equal(invalidTheme.success, false)
  assert.equal(insecureAvatar.success, false)
  assert.equal(foreignCloudAvatar.success, false)
  assert.equal(foreignHostAvatar.success, false)
})

test('profile media URL is restricted to this Cloudinary account and signed public-id path', () => {
  const userId = '64b000000000000000000001'
  const trusted = `https://res.cloudinary.com/revoidtest/image/upload/v123/players/${userId}/avatar.webp`
  assert.equal(isTrustedProfileMediaUrl(trusted, userId, 'avatar'), true)
  assert.equal(
    isTrustedProfileMediaUrl(
      `https://res.cloudinary.com/revoidtest.evil/image/upload/v123/players/${userId}/avatar.webp`,
      userId,
      'avatar',
    ),
    false,
  )
  assert.equal(
    isTrustedProfileMediaUrl(
      `https://res.cloudinary.com/revoidtest/image/upload/v123/players/another-user/avatar.webp`,
      userId,
      'avatar',
    ),
    false,
  )
  assert.equal(
    isTrustedProfileMediaUrl(
      `https://res.cloudinary.com/revoidtest/image/upload/v123/players/${userId}/banner.webp`,
      userId,
      'avatar',
    ),
    false,
  )
  assert.equal(
    isTrustedProfileMediaUrl(
      `https://res.cloudinary.com@evil.example/revoidtest/image/upload/players/${userId}/avatar.webp`,
      userId,
      'avatar',
    ),
    false,
  )
  assert.equal(
    isTrustedProfileMediaUrl(
      `http://res.cloudinary.com/revoidtest/image/upload/players/${userId}/avatar.webp`,
      userId,
      'avatar',
    ),
    false,
  )
})
