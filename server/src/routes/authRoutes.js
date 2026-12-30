import { Router } from 'express'
import {
  changePassword,
  forgotPassword,
  getCurrentUser,
  getCsrfToken,
  login,
  logout,
  register,
  requestVerification,
  resetPassword,
  verifyEmail,
} from '../controllers/authController.js'
import { authenticateAllowUnverified, authenticateOptional } from '../middleware/authenticate.js'
import {
  loginLimiter,
  passwordResetLimiter,
  registrationLimiter,
  verificationLimiter,
} from '../middleware/rateLimiters.js'
import { requireCsrf } from '../middleware/requireCsrf.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { clearAuthCookie } from '../services/cookieService.js'
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/authValidators.js'

const router = Router()

router.get('/csrf', authenticateOptional, getCsrfToken)
router.post(
  '/register',
  registrationLimiter,
  requireCsrf,
  validateRequest(registerSchema),
  register,
)
router.post('/login', loginLimiter, requireCsrf, validateRequest(loginSchema), login)
router.post('/logout', authenticateAllowUnverified, requireCsrf, logout)
router.get('/me', authenticateAllowUnverified, getCurrentUser)
router.patch(
  '/change-password',
  authenticateAllowUnverified,
  requireCsrf,
  validateRequest(changePasswordSchema),
  changePassword,
)
router.post(
  '/forgot-password',
  passwordResetLimiter,
  requireCsrf,
  validateRequest(forgotPasswordSchema),
  forgotPassword,
)
router.post(
  '/reset-password',
  passwordResetLimiter,
  requireCsrf,
  validateRequest(resetPasswordSchema),
  resetPassword,
)
router.post(
  '/email-verification/request',
  verificationLimiter,
  authenticateAllowUnverified,
  requireCsrf,
  requestVerification,
)
router.post(
  '/verify-email',
  verificationLimiter,
  requireCsrf,
  validateRequest(verifyEmailSchema),
  verifyEmail,
)

router.use((error, _req, res, next) => {
  clearAuthCookie(res)
  next(error)
})

export default router
