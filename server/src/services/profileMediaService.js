import { createHash } from 'node:crypto'
import { HttpError } from '../utils/httpError.js'

export function createProfileMediaSignature(userId, kind) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()
  const uploadPreset =
    kind === 'avatar'
      ? process.env.CLOUDINARY_AVATAR_UPLOAD_PRESET?.trim()
      : process.env.CLOUDINARY_BANNER_UPLOAD_PRESET?.trim()

  if (!cloudName || !apiKey || !apiSecret || !uploadPreset) {
    throw new HttpError(503, 'Profile image uploads are not configured')
  }

  const timestamp = Math.floor(Date.now() / 1000)
  const publicId = 'user-' + userId + '-' + kind
  const parameters = {
    public_id: publicId,
    timestamp: String(timestamp),
    upload_preset: uploadPreset,
  }

  const signaturePayload = Object.keys(parameters)
    .sort()
    .map((key) => key + '=' + parameters[key])
    .join('&')

  const signature = createHash('sha1')
    .update(signaturePayload + apiSecret)
    .digest('hex')

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    publicId,
    uploadPreset,
    uploadUrl: 'https://api.cloudinary.com/v1_1/' + cloudName + '/image/upload',
  }
}
