import { getGlobalLeaderboard } from '../services/tournamentService.js'

export async function globalLeaderboard(_req, res) {
  const standings = await getGlobalLeaderboard()
  res.status(200).json({ success: true, standings })
}
