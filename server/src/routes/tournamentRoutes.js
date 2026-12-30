import { Router } from 'express'
import {
  cancel,
  create,
  createMatchController,
  dashboard,
  detail,
  leaderboard,
  list,
  matches,
  myTournaments,
  publicPlayer,
  publicParticipants,
  myRegistration,
  register,
  registrations,
  remove,
  saveResults,
  update,
  updateMatchController,
  updateRegistration,
} from '../controllers/tournamentController.js'
import { authenticate, authenticateOptional } from '../middleware/authenticate.js'
import { requireCsrf } from '../middleware/requireCsrf.js'
import { requireRole } from '../middleware/requireRole.js'
import { validateQuery, validateRequest } from '../middleware/validateRequest.js'
import {
  createMatchSchema,
  createTournamentSchema,
  matchResultsSchema,
  registerTournamentSchema,
  updateMatchSchema,
  updateTournamentSchema,
  updateRegistrationStatusSchema,
  tournamentListQuerySchema,
} from '../validators/tournamentValidators.js'

const router = Router()

router.get('/', validateQuery(tournamentListQuerySchema), list)
router.get('/player/:username', publicPlayer)
router.get('/dashboard/me', authenticate, dashboard)
router.get('/my-tournaments', authenticate, myTournaments)
router.get('/:slug', detail)
router.get('/:id/registrations', authenticate, requireRole('SUPER_ADMIN'), registrations)
router.get('/:id/participants', publicParticipants)
router.get('/:id/my-registration', authenticate, myRegistration)
router.get('/:id/matches', authenticateOptional, matches)
router.get('/:id/leaderboard', leaderboard)
router.post(
  '/:id/register',
  authenticate,
  requireCsrf,
  validateRequest(registerTournamentSchema),
  register,
)
router.patch(
  '/admin/registrations/:id/status',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(updateRegistrationStatusSchema),
  updateRegistration,
)
router.delete('/:id/register', authenticate, requireCsrf, cancel)
router.post(
  '/admin',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(createTournamentSchema),
  create,
)
router.patch(
  '/admin/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(updateTournamentSchema),
  update,
)
router.delete('/admin/:id', authenticate, requireRole('SUPER_ADMIN'), requireCsrf, remove)
router.post(
  '/admin/:id/matches',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(createMatchSchema),
  createMatchController,
)
router.patch(
  '/admin/matches/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(updateMatchSchema),
  updateMatchController,
)
router.post(
  '/admin/matches/:id/results',
  authenticate,
  requireRole('SUPER_ADMIN'),
  requireCsrf,
  validateRequest(matchResultsSchema),
  saveResults,
)

export default router
