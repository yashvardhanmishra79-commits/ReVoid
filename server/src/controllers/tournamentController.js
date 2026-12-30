import {
  cancelTournamentRegistration,
  createMatch,
  createTournament,
  deleteTournament,
  getDashboard,
  getMyTournaments,
  getPublicPlayer,
  getTournamentBySlug,
  getTournamentLeaderboard,
  getTournamentMatches,
  getTournamentRegistrations,
  getPublicTournamentParticipants,
  getMyTournamentRegistration,
  listTournaments,
  listAdminTournaments,
  registerForTournament,
  saveMatchResults,
  updateMatch,
  updateTournament,
  updateRegistrationStatus,
} from '../services/tournamentService.js'

export async function list(req, res) {
  const tournaments = await listTournaments(req.validatedQuery)
  res.status(200).json({ success: true, tournaments })
}

export async function adminList(req, res) {
  const tournaments = await listAdminTournaments(req.validatedQuery)
  res.status(200).json({ success: true, tournaments })
}

export async function detail(req, res) {
  const tournament = await getTournamentBySlug(req.params.slug)
  res.status(200).json({ success: true, tournament })
}

export async function register(req, res) {
  const registration = await registerForTournament(req.user._id.toString(), req.params.id, req.body)
  res.status(201).json({ success: true, registration })
}

export async function cancel(req, res) {
  const registration = await cancelTournamentRegistration(req.user._id.toString(), req.params.id)
  res.status(200).json({ success: true, registration })
}

export async function myTournaments(req, res) {
  const tournaments = await getMyTournaments(req.user._id.toString())
  res.status(200).json({ success: true, tournaments })
}

export async function registrations(req, res) {
  const participants = await getTournamentRegistrations(req.params.id)
  res.status(200).json({ success: true, participants })
}

export async function publicParticipants(req, res) {
  const participants = await getPublicTournamentParticipants(req.params.id)
  res.status(200).json({ success: true, participants })
}

export async function myRegistration(req, res) {
  const registration = await getMyTournamentRegistration(req.user._id.toString(), req.params.id)
  res.status(200).json({ success: true, registration })
}

export async function matches(req, res) {
  const tournamentMatches = await getTournamentMatches(
    req.params.id,
    req.user?._id?.toString(),
    req.user?.role,
  )
  res.status(200).json({ success: true, matches: tournamentMatches })
}

export async function leaderboard(req, res) {
  const standings = await getTournamentLeaderboard(req.params.id)
  res.status(200).json({ success: true, standings })
}

export async function publicPlayer(req, res) {
  const player = await getPublicPlayer(req.params.username)
  res.status(200).json({ success: true, player })
}

export async function dashboard(req, res) {
  const data = await getDashboard(req.user._id.toString())
  res.status(200).json({ success: true, dashboard: data })
}

export async function create(req, res) {
  const tournament = await createTournament(req.user._id.toString(), req.body)
  res.status(201).json({ success: true, tournament })
}

export async function update(req, res) {
  const tournament = await updateTournament(req.user._id.toString(), req.params.id, req.body)
  res.status(200).json({ success: true, tournament })
}

export async function remove(req, res) {
  await deleteTournament(req.user._id.toString(), req.params.id)
  res.status(200).json({ success: true, message: 'Tournament deleted' })
}

export async function createMatchController(req, res) {
  const match = await createMatch(req.user._id.toString(), req.params.id, req.body)
  res.status(201).json({ success: true, match })
}

export async function updateMatchController(req, res) {
  const match = await updateMatch(req.user._id.toString(), req.params.id, req.body)
  res.status(200).json({ success: true, match })
}

export async function saveResults(req, res) {
  await saveMatchResults(req.user._id.toString(), req.params.id, req.body.results)
  res.status(200).json({ success: true, message: 'Match results saved' })
}

export async function updateRegistration(req, res) {
  const registration = await updateRegistrationStatus(
    req.user._id.toString(),
    req.params.id,
    req.body.status,
  )
  res.status(200).json({ success: true, registration })
}
