import { updateUserProfile } from '../services/authService.js'
import { createProfileMediaSignature } from '../services/profileMediaService.js'
import { serializeUser } from '../utils/userSerializer.js'

export async function updateProfile(req, res) {
  const user = await updateUserProfile(req.user._id.toString(), req.body)
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: serializeUser(user),
  })
}

export function getProfileMediaSignature(req, res) {
  res.status(200).json({
    success: true,
    ...createProfileMediaSignature(req.user._id.toString(), req.body.kind),
  })
}
