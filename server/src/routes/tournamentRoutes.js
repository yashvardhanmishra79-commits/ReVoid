import { Router } from 'express'
import {
  cancel,
  adminList,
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
import {
  validateObjectIdParam,
  validateQuery,
  validateRequest,
} from '../middleware/validateRequest.js'
import {
  createMatchSchema,
  createTournamentSchema,
  matchResultsSchema,
  registerTournamentSchema,
  updateMatchSchema,
  updateTournamentSchema,
  updateRegistrationStatusSchema,
  listAdminTournamentsQuerySchema,
  listTournamentsQuerySchema,
} from '../validators/tournamentValidators.js'

const router = Router()

router.get('/', validateQuery(listTournamentsQuerySchema), list)
router.get(
  '/admin',
  authenticate,
  requireRole('SUPER_ADMIN'),
  validateQuery(listAdminTournamentsQuerySchema),
  adminList,
)
router.get('/player/:username', publicPlayer)
router.get('/dashboard/me', authenticate, dashboard)
router.get('/my-tournaments', authenticate, myTournaments)
router.get('/:slug', detail)
router.get(
  '/:id/registrations',
  authenticate,
  requireRole('SUPER_ADMIN'),
  validateObjectIdParam(),
  registrations,
)
router.get('/:id/participants', validateObjectIdParam(), publicParticipants)
router.get('/:id/my-registration', authenticate, validateObjectIdParam(), myRegistration)
router.get('/:id/matches', authenticateOptional, validateObjectIdParam(), matches)
router.get('/:id/leaderboard', validateObjectIdParam(), leaderboard)
router.post(
  '/:id/register',
  authenticate,
  validateObjectIdParam(),
  requireCsrf,
  validateRequest(registerTournamentSchema),
  register,
)
router.patch(
  '/admin/registrations/:id/status',
  authenticate,
  requireRole('SUPER_ADMIN'),
  validateObjectIdParam(),
  requireCsrf,
  validateRequest(updateRegistrationStatusSchema),
  updateRegistration,
)
router.delete('/:id/register', authenticate, validateObjectIdParam(), requireCsrf, cancel)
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
  validateObjectIdParam(),
  requireCsrf,
  validateRequest(updateTournamentSchema),
  update,
)
router.delete(
  '/admin/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  validateObjectIdParam(),
  requireCsrf,
  remove,
)
router.post(
  '/admin/:id/matches',
  authenticate,
  requireRole('SUPER_ADMIN'),
  validateObjectIdParam(),
  requireCsrf,
  validateRequest(createMatchSchema),
  createMatchController,
)
router.patch(
  '/admin/matches/:id',
  authenticate,
  requireRole('SUPER_ADMIN'),
  validateObjectIdParam(),
  requireCsrf,
  validateRequest(updateMatchSchema),
  updateMatchController,
)
router.post(
  '/admin/matches/:id/results',
  authenticate,
  requireRole('SUPER_ADMIN'),
  validateObjectIdParam(),
  requireCsrf,
  validateRequest(matchResultsSchema),
  saveResults,
)

export default router
