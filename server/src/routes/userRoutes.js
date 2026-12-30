import { Router } from 'express'
import {
  getProfileMediaSignature,
  updateProfile,
} from '../controllers/userController.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireCsrf } from '../middleware/requireCsrf.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  profileMediaSignatureSchema,
  updateProfileSchema,
} from '../validators/userValidators.js'

const router = Router()

router.patch('/me', authenticate, requireCsrf, validateRequest(updateProfileSchema), updateProfile)
router.post(
  '/me/media-signature',
  authenticate,
  requireCsrf,
  validateRequest(profileMediaSignatureSchema),
  getProfileMediaSignature,
)

export default router
