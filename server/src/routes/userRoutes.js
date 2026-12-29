import { Router } from 'express'
import { updateProfile } from '../controllers/userController.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireCsrf } from '../middleware/requireCsrf.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { updateProfileSchema } from '../validators/userValidators.js'

const router = Router()

router.patch('/me', authenticate, requireCsrf, validateRequest(updateProfileSchema), updateProfile)

export default router
