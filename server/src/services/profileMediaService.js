import { createHash } from 'node:crypto'
import { env } from '../config/env.js'
import { HttpError } from '../utils/httpError.js'

export function createProfileMediaSignature(userId, kind) {
  const uploadPreset =
    kind === 'avatar' ? env.CLOUDINARY_AVATAR_UPLOAD_PRESET : env.CLOUDINARY_BANNER_UPLOAD_PRESET

  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET || !uploadPreset) {
    throw new HttpError(503, 'Profile image uploads are not configured')
  }

  const timestamp = Math.floor(Date.now() / 1000)
  const publicId = 'players/' + userId + '/' + kind
  const parameters = {
    public_id: publicId,
    timestamp: String(timestamp),
    upload_preset: uploadPreset,
  }
  const payload = Object.keys(parameters).sort().map((key) => key + '=' + parameters[key]).join('&')
  const signature = createHash('sha1').update(payload + env.CLOUDINARY_API_SECRET).digest('hex')

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    publicId,
    uploadPreset,
    uploadUrl: 'https://api.cloudinary.com/v1_1/' + env.CLOUDINARY_CLOUD_NAME + '/image/upload',
  }
}
