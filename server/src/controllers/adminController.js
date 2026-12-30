import {
  adminOverview,
  getAuditLogs,
  listUsers,
  updateUserRole,
  updateUserStatus,
} from '../services/tournamentService.js'
import { serializeUser } from '../utils/userSerializer.js'

export function getAdminSession(req, res) {
  res.status(200).json({
    success: true,
    message: 'Super Admin access verified',
    user: serializeUser(req.user),
  })
}

export async function overview(_req, res) {
  const data = await adminOverview()
  res.status(200).json({ success: true, overview: data })
}

export async function users(req, res) {
  const data = await listUsers(req.validatedQuery)
  res.status(200).json({ success: true, users: data })
}

export async function role(req, res) {
  const user = await updateUserRole(req.user._id.toString(), req.params.id, req.body.role)
  res.status(200).json({ success: true, user })
}

export async function status(req, res) {
  const user = await updateUserStatus(req.user._id.toString(), req.params.id, req.body.isActive)
  res.status(200).json({ success: true, user })
}

export async function audit(_req, res) {
  const logs = await getAuditLogs()
  res.status(200).json({ success: true, logs })
}
