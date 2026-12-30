import { Router } from 'express'
import { globalLeaderboard } from '../controllers/leaderboardController.js'

const router = Router()

router.get('/', globalLeaderboard)

export default router
