import { Router } from 'express'
import { getAdminSession } from '../controllers/adminController.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/me', authenticate, requireRole('SUPER_ADMIN'), getAdminSession)

export default router
