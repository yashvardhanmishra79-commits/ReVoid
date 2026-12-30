import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'

import { createProfileMediaSignature } from '../services/profileMediaService.js'

test('profile media signatures use fixed per-player identifiers and signed presets', () => {
  const originalEnvironment = {
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    CLOUDINARY_AVATAR_UPLOAD_PRESET: process.env.CLOUDINARY_AVATAR_UPLOAD_PRESET,
    CLOUDINARY_BANNER_UPLOAD_PRESET: process.env.CLOUDINARY_BANNER_UPLOAD_PRESET,
  }

  process.env.CLOUDINARY_CLOUD_NAME = 'revoidtest'
  process.env.CLOUDINARY_API_KEY = '123456789'
  process.env.CLOUDINARY_API_SECRET = 'cloudinary-test-secret'
  process.env.CLOUDINARY_AVATAR_UPLOAD_PRESET = 'revoid_avatar_signed'
  process.env.CLOUDINARY_BANNER_UPLOAD_PRESET = 'revoid_banner_signed'

  try {
    const userId = '64a123456789abcdef123456'
    const avatar = createProfileMediaSignature(userId, 'avatar')
    const banner = createProfileMediaSignature(userId, 'banner')

    assert.equal(avatar.publicId, 'user-' + userId + '-avatar')
    assert.equal(avatar.uploadPreset, 'revoid_avatar_signed')
    assert.equal(banner.publicId, 'user-' + userId + '-banner')
    assert.equal(banner.uploadPreset, 'revoid_banner_signed')
    assert.equal(avatar.cloudName, 'revoidtest')
    assert.match(avatar.uploadUrl, /^https:\/\/api\.cloudinary\.com\//)

    const avatarPayload = [
      'public_id=' + avatar.publicId,
      'timestamp=' + avatar.timestamp,
      'upload_preset=' + avatar.uploadPreset,
    ].join('&')
    const expectedSignature = createHash('sha1')
      .update(avatarPayload + process.env.CLOUDINARY_API_SECRET)
      .digest('hex')

    assert.equal(avatar.signature, expectedSignature)
    assert.match(avatar.signature, /^[a-f0-9]{40}$/)
  } finally {
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = value
      }
    }
  }
})

test('profile media signing fails closed when Cloudinary is not configured', () => {
  const originalCloudName = process.env.CLOUDINARY_CLOUD_NAME
  delete process.env.CLOUDINARY_CLOUD_NAME

  try {
    assert.throws(
      () => createProfileMediaSignature('64a123456789abcdef123456', 'avatar'),
      (error) => error.statusCode === 503,
    )
  } finally {
    if (originalCloudName !== undefined) {
      process.env.CLOUDINARY_CLOUD_NAME = originalCloudName
    }
  }
})
