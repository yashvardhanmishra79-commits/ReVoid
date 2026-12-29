import { HttpError } from '../utils/httpError.js'

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      next(new HttpError(403, 'Insufficient permissions'))
      return
    }

    next()
  }
}
