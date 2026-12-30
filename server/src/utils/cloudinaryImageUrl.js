import { env } from '../config/env.js'

export function isCloudinaryImageUrl(value) {
  if (!env.CLOUDINARY_CLOUD_NAME) return false

  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname.startsWith(`/${env.CLOUDINARY_CLOUD_NAME}/image/upload/`)
    )
  } catch {
    return false
  }
}
