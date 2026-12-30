import { Router } from 'express'
import {
  audit,
  getAdminSession,
  overview,
  role,
  status,
  users,
} from '../controllers/adminController.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireRole } from '../middleware/requireRole.js'
import { requireCsrf } from '../middleware/requireCsrf.js'
import { validateQuery, validateRequest } from '../middleware/validateRequest.js'
import { listUsersQuerySchema } from '../validators/adminValidators.js'
import { updateUserRoleSchema, updateUserStatusSchema } from '../validators/tournamentValidators.js'

const router = Router()

router.get('/me', authenticate, requireRole('SUPER_ADMIN'), getAdminSession)
router.get('/overview', authenticate, requireRole('SUPER_ADMIN'), overview)
router.get('/users', authenticate, requireRole('SUPER_ADMIN'), validateQuery(listUsersQuerySchema), users)
router.patch(
  '/users/:id/role',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(updateUserRoleSchema),
  role,
)
router.patch(
  '/users/:id/status',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(updateUserStatusSchema),
  status,
)
router.get('/audit', authenticate, requireRole('SUPER_ADMIN'), audit)

export default router
