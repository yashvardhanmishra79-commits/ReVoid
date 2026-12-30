import { createHash } from 'node:crypto'
import { HttpError } from '../utils/httpError.js'

export function createProfileMediaSignature(userId, kind) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim()

  if (!cloudName || !apiKey || !apiSecret || !uploadPreset) {
    throw new HttpError(503, 'Profile image uploads are not configured')
  }

  const timestamp = Math.floor(Date.now() / 1000)
  const transformation =
    kind === 'avatar'
      ? 'c_fill,g_face,w_512,h_512,q_auto,f_auto'
      : 'c_fill,w_1600,h_600,q_auto,f_auto'

  const parameters = {
    folder: 'revoid/profiles',
    overwrite: 'true',
    public_id: 'user-' + userId + '-' + kind,
    timestamp: String(timestamp),
    transformation,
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
    folder: parameters.folder,
    publicId: parameters.public_id,
    overwrite: true,
    transformation,
    uploadPreset,
    uploadUrl: 'https://api.cloudinary.com/v1_1/' + cloudName + '/image/upload',
  }
}
