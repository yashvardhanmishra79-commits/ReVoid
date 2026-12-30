import { api } from './api.js'

export async function getTournaments(params = {}) {
  const normalizedParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined,
    ),
  )
  const response = await api.get('/tournaments', { params: normalizedParams })
  return response.data.tournaments
}

export async function getAdminTournaments(params = {}) {
  const response = await api.get('/tournaments/admin', { params })
  return response.data.tournaments
}

export async function getTournament(slug) {
  const response = await api.get(`/tournaments/${slug}`)
  return response.data.tournament
}

export async function getTournamentRegistrations(id) {
  const response = await api.get(`/tournaments/${id}/registrations`)
  return response.data.participants
}

export async function getTournamentParticipants(id) {
  const response = await api.get(`/tournaments/${id}/participants`)
  return response.data.participants
}

export async function getMyTournamentRegistration(id) {
  const response = await api.get(`/tournaments/${id}/my-registration`)
  return response.data.registration
}

export async function getTournamentMatches(id) {
  const response = await api.get(`/tournaments/${id}/matches`)
  return response.data.matches
}

export async function getTournamentLeaderboard(id) {
  const response = await api.get(`/tournaments/${id}/leaderboard`)
  return response.data.standings
}

export async function registerForTournament(id, input) {
  const response = await api.post(`/tournaments/${id}/register`, input)
  return response.data.registration
}

export async function cancelTournamentRegistration(id) {
  const response = await api.delete(`/tournaments/${id}/register`)
  return response.data.registration
}

export async function getMyTournaments() {
  const response = await api.get('/tournaments/my-tournaments')
  return response.data.tournaments
}

export async function getDashboard() {
  const response = await api.get('/tournaments/dashboard/me')
  return response.data.dashboard
}

export async function getPublicPlayer(username) {
  const response = await api.get(`/tournaments/player/${username}`)
  return response.data.player
}

export async function getGlobalLeaderboard() {
  const response = await api.get('/leaderboards')
  return response.data.standings
}

export async function createTournament(input) {
  const response = await api.post('/tournaments/admin', input)
  return response.data.tournament
}

export async function updateTournament(id, input) {
  const response = await api.patch(`/tournaments/admin/${id}`, input)
  return response.data.tournament
}

export async function deleteTournament(id) {
  await api.delete(`/tournaments/admin/${id}`)
}

export async function createMatch(tournamentId, input) {
  const response = await api.post(`/tournaments/admin/${tournamentId}/matches`, input)
  return response.data.match
}

export async function updateMatch(matchId, input) {
  const response = await api.patch(`/tournaments/admin/matches/${matchId}`, input)
  return response.data.match
}

export async function saveMatchResults(matchId, results) {
  await api.post(`/tournaments/admin/matches/${matchId}/results`, { results })
}

export async function updateRegistrationStatus(id, status) {
  const response = await api.patch(`/tournaments/admin/registrations/${id}/status`, {
    status,
  })
  return response.data.registration
}

export async function getAdminOverview() {
  const response = await api.get('/admin/overview')
  return response.data.overview
}

export async function getAdminUsers(params = {}) {
  const response = await api.get('/admin/users', { params })
  return response.data.users
}

export async function updateAdminUserRole(id, role) {
  const response = await api.patch(`/admin/users/${id}/role`, { role })
  return response.data.user
}

export async function updateAdminUserStatus(id, isActive) {
  const response = await api.patch(`/admin/users/${id}/status`, { isActive })
  return response.data.user
}

export async function getAdminAudit() {
  const response = await api.get('/admin/audit')
  return response.data.logs
}
