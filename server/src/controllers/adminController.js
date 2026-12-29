import { serializeUser } from '../utils/userSerializer.js'

export function getAdminSession(req, res) {
  res.status(200).json({
    success: true,
    message: 'Super Admin access verified',
    user: serializeUser(req.user),
  })
}
