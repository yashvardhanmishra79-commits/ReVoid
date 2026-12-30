import AuditLog from '../models/AuditLog.js'
import Match from '../models/Match.js'
import MatchResult from '../models/MatchResult.js'
import Tournament from '../models/Tournament.js'
import TournamentRegistration from '../models/TournamentRegistration.js'
import User from '../models/User.js'
import mongoose from 'mongoose'
import { HttpError } from '../utils/httpError.js'

function isDuplicateKeyError(error) {
  return error?.code === 11000
}

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function serializeTournament(tournament) {
  return {
    id: tournament._id.toString(),
    title: tournament.title,
    slug: tournament.slug,
    description: tournament.description,
    gameCompatibility: tournament.gameCompatibility,
    mode: tournament.mode,
    status: tournament.status,
    startAt: tournament.startAt,
    registrationEndsAt: tournament.registrationEndsAt,
    maxParticipants: tournament.maxParticipants,
    registeredCount: tournament.registeredCount ?? 0,
    entryFee: tournament.entryFee,
    prizePool: tournament.prizePool ?? null,
    rules: tournament.rules ?? null,
    map: tournament.map ?? null,
    serverRegion: tournament.serverRegion ?? null,
    thumbnail: tournament.thumbnail ?? null,
    createdAt: tournament.createdAt,
    updatedAt: tournament.updatedAt,
  }
}

async function assertPublicTournamentVisible(tournamentId) {
  const tournament = await Tournament.findById(tournamentId).select('status')

  if (!tournament || ['DRAFT', 'CANCELLED'].includes(tournament.status)) {
    throw new HttpError(404, 'Tournament not found')
  }
}

function serializeRegistration(registration) {
  return {
    id: registration._id.toString(),
    tournament: registration.tournament?.slug ?? registration.tournament,
    user: registration.user?.username
      ? {
          id: registration.user._id.toString(),
          username: registration.user.username,
          displayName: registration.user.displayName,
          ign: registration.user.ign ?? null,
          freeFireUid: registration.user.freeFireUid ?? null,
          avatar: registration.user.avatar ?? null,
        }
      : registration.user,
    teamName: registration.teamName ?? null,
    teamMembers: registration.teamMembers ?? [],
    status: registration.status,
    registeredAt: registration.createdAt,
  }
}

async function logAction(actorId, action, targetType, targetId, metadata) {
  await AuditLog.create({
    actor: actorId,
    action,
    targetType,
    targetId,
    metadata,
  })
}

export async function listTournaments({ search, status, gameCompatibility, mode } = {}) {
  const query = {
    status: { $nin: ['DRAFT', 'CANCELLED'] },
  }

  if (search) {
    query.$text = { $search: search }
  }

  if (status) {
    if (['DRAFT', 'CANCELLED'].includes(status)) {
      return []
    }
    query.status = status
  }

  if (gameCompatibility) {
    query.gameCompatibility = { $in: [gameCompatibility, 'BOTH'] }
  }

  if (mode) {
    query.mode = mode
  }

  const tournaments = await Tournament.find(query).sort({ startAt: 1 })
  return tournaments.map(serializeTournament)
}

export async function getTournamentBySlug(slug) {
  const tournament = await Tournament.findOne({
    slug,
    status: { $nin: ['DRAFT', 'CANCELLED'] },
  })

  if (!tournament) {
    throw new HttpError(404, 'Tournament not found')
  }

  return serializeTournament(tournament)
}

export async function registerForTournament(userId, tournamentId, input) {
  const tournament = await Tournament.findById(tournamentId)

  if (!tournament) {
    throw new HttpError(404, 'Tournament not found')
  }

  if (tournament.entryFee > 0) {
    throw new HttpError(409, 'Paid tournament registration is not available')
  }

  if (tournament.status !== 'REGISTRATION_OPEN' || tournament.registrationEndsAt <= new Date()) {
    throw new HttpError(409, 'Tournament registration is closed')
  }

  const existing = await TournamentRegistration.findOne({
    tournament: tournament._id,
    user: userId,
  })

  if (existing && existing.status !== 'CANCELLED') {
    throw new HttpError(409, 'You are already registered')
  }

  const expectedMembers = tournament.mode === 'SOLO' ? 1 : tournament.mode === 'DUO' ? 2 : 4
  const teammateUsernames = input.teamMembers ?? []
  const uniqueTeammateUsernames = [...new Set(teammateUsernames)]

  if (tournament.mode === 'SOLO' && teammateUsernames.length > 0) {
    throw new HttpError(400, 'Solo tournaments cannot include team members')
  }

  if (uniqueTeammateUsernames.length !== teammateUsernames.length) {
    throw new HttpError(400, 'Teammate usernames must be unique')
  }

  const currentUser = await User.findById(userId)

  if (!currentUser || !currentUser.isActive) {
    throw new HttpError(401, 'Authentication required')
  }

  if (teammateUsernames.includes(currentUser.username)) {
    throw new HttpError(400, 'Current user cannot be listed as a teammate')
  }

  if (tournament.mode !== 'SOLO' && !input.teamName) {
    throw new HttpError(400, 'Team name is required')
  }

  if (tournament.mode !== 'SOLO' && teammateUsernames.length !== expectedMembers - 1) {
    throw new HttpError(
      400,
      `${tournament.mode} registration requires ${expectedMembers - 1} teammate usernames`,
    )
  }

  const teammateUsers =
    teammateUsernames.length > 0
      ? await User.find({
          username: { $in: teammateUsernames },
          isActive: true,
        })
      : []

  if (teammateUsers.length !== teammateUsernames.length) {
    throw new HttpError(400, 'One or more teammates were not found')
  }

  const teamMemberIds = teammateUsers.map((member) => member._id)
  const participantIds = [currentUser._id, ...teamMemberIds]
  const conflictingRegistration = await TournamentRegistration.findOne({
    tournament: tournament._id,
    status: { $in: ['REGISTERED', 'WAITLISTED'] },
    $or: [{ user: { $in: participantIds } }, { teamMembers: { $in: participantIds } }],
  }).select('_id')

  if (conflictingRegistration) {
    throw new HttpError(409, 'A player can only join one team in this tournament')
  }

  const rawTournament = await Tournament.findById(tournamentId).lean()

  if (rawTournament?.registeredCount === undefined) {
    const activeRegistrationCount = await TournamentRegistration.countDocuments({
      tournament: tournament._id,
      status: 'REGISTERED',
    })
    await Tournament.updateOne(
      { _id: tournament._id, registeredCount: { $exists: false } },
      { $set: { registeredCount: activeRegistrationCount } },
    )
  }

  let reserved = false
  const reservedTournament = await Tournament.findOneAndUpdate(
    {
      _id: tournament._id,
      status: 'REGISTRATION_OPEN',
      registrationEndsAt: { $gt: new Date() },
      entryFee: 0,
      $expr: {
        $lt: [{ $ifNull: ['$registeredCount', 0] }, '$maxParticipants'],
      },
    },
    { $inc: { registeredCount: 1 } },
    { returnDocument: 'after' },
  )

  if (reservedTournament) {
    reserved = true
  } else {
    const latestTournament = await Tournament.findById(tournament._id).select(
      'status registrationEndsAt entryFee',
    )
    if (!latestTournament) throw new HttpError(404, 'Tournament not found')
    if (
      latestTournament.status !== 'REGISTRATION_OPEN' ||
      latestTournament.registrationEndsAt <= new Date() ||
      latestTournament.entryFee > 0
    ) {
      throw new HttpError(409, 'Tournament registration is closed')
    }
  }

  const status = reserved ? 'REGISTERED' : 'WAITLISTED'

  try {
    const registration = existing
      ? await TournamentRegistration.findOneAndUpdate(
          { _id: existing._id, status: 'CANCELLED' },
          {
            teamName: input.teamName,
            teamMembers: teamMemberIds,
            status,
          },
          { returnDocument: 'after', runValidators: true },
        )
      : await TournamentRegistration.create({
          tournament: tournament._id,
          user: userId,
          teamName: input.teamName,
          teamMembers: teamMemberIds,
          status,
        })

    if (!registration) {
      throw new HttpError(409, 'Registration status changed; refresh and try again')
    }

    return serializeRegistration(registration)
  } catch (error) {
    if (reserved) {
      await Tournament.updateOne(
        { _id: tournament._id, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } },
      )
    }
    if (isDuplicateKeyError(error)) {
      throw new HttpError(409, 'You are already registered')
    }

    throw error
  }
}

export async function cancelTournamentRegistration(userId, tournamentId) {
  const registration = await TournamentRegistration.findOne({
    tournament: tournamentId,
    user: userId,
  })

  if (!registration || registration.status === 'CANCELLED') {
    throw new HttpError(404, 'Registration not found')
  }

  const updatedRegistration = await TournamentRegistration.findOneAndUpdate(
    { _id: registration._id, status: registration.status },
    { $set: { status: 'CANCELLED' } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!updatedRegistration) {
    throw new HttpError(409, 'Registration status changed; refresh and try again')
  }
  if (registration.status === 'REGISTERED') {
    await Tournament.updateOne(
      { _id: tournamentId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } },
    )
  }
  return serializeRegistration(updatedRegistration)
}

export async function getMyTournaments(userId) {
  const registrations = await TournamentRegistration.find({
    $or: [{ user: userId }, { teamMembers: userId }],
    status: { $ne: 'CANCELLED' },
  })
    .populate('tournament')
    .sort({ createdAt: -1 })

  return registrations.map((registration) => ({
    registration: serializeRegistration(registration),
    tournament: serializeTournament(registration.tournament),
  }))
}

export async function getTournamentRegistrations(tournamentId) {
  await assertPublicTournamentVisible(tournamentId)
  const registrations = await TournamentRegistration.find({
    tournament: tournamentId,
    status: { $ne: 'CANCELLED' },
  })
    .populate('user', 'username displayName ign freeFireUid avatar')
    .populate('teamMembers', 'username displayName ign freeFireUid avatar')
    .sort({ createdAt: 1 })
  return registrations.map(serializeRegistration)
}

export async function getPublicTournamentParticipants(tournamentId) {
  await assertPublicTournamentVisible(tournamentId)
  const registrations = await TournamentRegistration.find({
    tournament: tournamentId,
    status: 'REGISTERED',
  })
    .populate('user', 'username displayName ign avatar')
    .populate('teamMembers', 'username displayName ign avatar')
    .sort({ createdAt: 1 })

  return registrations.map((registration) => ({
    id: registration._id.toString(),
    user: registration.user ? {
      id: registration.user._id.toString(),
      username: registration.user.username,
      displayName: registration.user.displayName,
      ign: registration.user.ign ?? null,
      avatar: registration.user.avatar ?? null,
    } : null,
    teamName: registration.teamName ?? null,
    teamMembers: registration.teamMembers.map((member) => ({
      id: member._id.toString(),
      username: member.username,
      displayName: member.displayName,
      ign: member.ign ?? null,
      avatar: member.avatar ?? null,
    })),
  }))
}

export async function getMyTournamentRegistration(userId, tournamentId) {
  const registration = await TournamentRegistration.findOne({
    tournament: tournamentId,
    status: { $ne: 'CANCELLED' },
    $or: [{ user: userId }, { teamMembers: userId }],
  })
    .populate('user', 'username displayName ign avatar')
    .populate('teamMembers', 'username displayName ign avatar')

  if (!registration) return null
  return {
    id: registration._id.toString(),
    status: registration.status,
    teamName: registration.teamName ?? null,
    user: registration.user ? {
      username: registration.user.username,
      displayName: registration.user.displayName,
      avatar: registration.user.avatar ?? null,
    } : null,
    teamMembers: registration.teamMembers.map((member) => ({
      username: member.username,
      displayName: member.displayName,
      avatar: member.avatar ?? null,
    })),
  }
}

export async function updateRegistrationStatus(actorId, registrationId, status) {
  const current = await TournamentRegistration.findById(registrationId)
  if (!current) throw new HttpError(404, 'Registration not found')
  if (current.status === status) return serializeRegistration(current)

  let reservedSlot = false
  if (status === 'REGISTERED' && current.status !== 'REGISTERED') {
    const tournament = await Tournament.findById(current.tournament).select('_id')
    if (!tournament) throw new HttpError(404, 'Tournament not found')
    const reservation = await Tournament.findOneAndUpdate(
      {
        _id: tournament._id,
        $expr: {
          $lt: [{ $ifNull: ['$registeredCount', 0] }, '$maxParticipants'],
        },
      },
      { $inc: { registeredCount: 1 } },
      { returnDocument: 'after' },
    )
    if (!reservation) throw new HttpError(409, 'Tournament capacity is full')
    reservedSlot = true
  }

  const registration = await TournamentRegistration.findOneAndUpdate(
    { _id: registrationId, status: current.status },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!registration) {
    if (reservedSlot) {
      await Tournament.updateOne(
        { _id: current.tournament, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } },
      )
    }
    throw new HttpError(409, 'Registration status changed; refresh and try again')
  }

  if (current.status === 'REGISTERED' && status !== 'REGISTERED') {
    await Tournament.updateOne(
      { _id: current.tournament, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } },
    )
  }
  await logAction(actorId, 'REGISTRATION_STATUS_UPDATE', 'Registration', registrationId, { status })
  return serializeRegistration(registration)
}

export async function getTournamentMatches(tournamentId, userId = null, role = null) {
  await assertPublicTournamentVisible(tournamentId)
  const matches = await Match.find({ tournament: tournamentId }).sort({ scheduledAt: 1 })
  const isAdmin = role === 'SUPER_ADMIN'
  const isParticipant =
    Boolean(userId) &&
    Boolean(
      await TournamentRegistration.exists({
        tournament: tournamentId,
        status: 'REGISTERED',
        $or: [{ user: userId }, { teamMembers: userId }],
      }),
    )
  const canViewCredentials = isAdmin || isParticipant

  return matches.map((match) => ({
    id: match._id.toString(),
    stage: match.stage,
    matchNumber: match.matchNumber,
    scheduledAt: match.scheduledAt,
    status: match.status,
    roomId: canViewCredentials ? (match.roomId ?? null) : null,
    roomPassword: canViewCredentials ? (match.roomPassword ?? null) : null,
    notes: match.notes ?? null,
  }))
}

export async function getTournamentLeaderboard(tournamentId) {
  await assertPublicTournamentVisible(tournamentId)
  const tournamentObjectId = new mongoose.Types.ObjectId(tournamentId)
  const rows = await MatchResult.aggregate([
    { $match: { tournament: tournamentObjectId } },
    {
      $group: {
        _id: '$registration',
        points: { $sum: '$points' },
        kills: { $sum: '$kills' },
        matches: { $sum: 1 },
        bestPlacement: { $min: '$placement' },
      },
    },
    { $sort: { points: -1, kills: -1, bestPlacement: 1 } },
  ])

  const registrations = await TournamentRegistration.find({
    _id: { $in: rows.map((row) => row._id) },
    status: 'REGISTERED',
  }).populate('user', 'username displayName avatar')

  const registrationMap = new Map(
    registrations.map((registration) => [registration._id.toString(), registration]),
  )

  const standings = []
  for (const row of rows) {
    const registration = registrationMap.get(row._id.toString())
    if (!registration) continue
    standings.push({
      rank: standings.length + 1,
      registrationId: row._id.toString(),
      teamName: registration?.teamName ?? null,
      username: registration?.user?.username ?? 'Unknown player',
      displayName: registration?.user?.displayName ?? 'Unknown player',
      avatar: registration?.user?.avatar ?? null,
      points: row.points,
      kills: row.kills,
      matches: row.matches,
      bestPlacement: row.bestPlacement,
    })
  }
  return standings
}

export async function getGlobalLeaderboard() {
  const rows = await MatchResult.aggregate([
    {
      $group: {
        _id: '$registration',
        points: { $sum: '$points' },
        kills: { $sum: '$kills' },
        matches: { $sum: 1 },
        bestPlacement: { $min: '$placement' },
      },
    },
    { $sort: { points: -1, kills: -1, bestPlacement: 1 } },
    { $limit: 100 },
  ])

  const registrations = await TournamentRegistration.find({
    _id: { $in: rows.map((row) => row._id) },
    status: 'REGISTERED',
  }).populate('user', 'username displayName avatar')
  const registrationMap = new Map(
    registrations.map((registration) => [registration._id.toString(), registration]),
  )

  const standings = []
  for (const row of rows) {
    const registration = registrationMap.get(row._id.toString())
    if (!registration) continue
    standings.push({
      rank: standings.length + 1,
      username: registration?.user?.username ?? 'Unknown player',
      displayName: registration?.user?.displayName ?? 'Unknown player',
      avatar: registration?.user?.avatar ?? null,
      points: row.points,
      kills: row.kills,
      matches: row.matches,
      bestPlacement: row.bestPlacement,
    })
  }
  return standings
}

export async function getPublicPlayer(username) {
  const user = await User.findOne({ username, isActive: true })

  if (!user) {
    throw new HttpError(404, 'Player not found')
  }

  const [registrationCount, matchRows] = await Promise.all([
    TournamentRegistration.countDocuments({
      $or: [{ user: user._id }, { teamMembers: user._id }],
      status: 'REGISTERED',
    }),
    MatchResult.aggregate([
      {
        $lookup: {
          from: 'tournamentregistrations',
          localField: 'registration',
          foreignField: '_id',
          as: 'registration',
        },
      },
      { $unwind: '$registration' },
      {
        $match: {
          'registration.status': 'REGISTERED',
          $or: [
            { 'registration.user': user._id },
            { 'registration.teamMembers': user._id },
          ],
        },
      },
      {
        $group: {
          _id: null,
          matches: { $sum: 1 },
          kills: { $sum: '$kills' },
          points: { $sum: '$points' },
          bestPlacement: { $min: '$placement' },
        },
      },
    ]),
  ])

  const stats = matchRows[0] ?? {
    matches: 0,
    kills: 0,
    points: 0,
    bestPlacement: null,
  }

  return {
    username: user.username,
    displayName: user.displayName,
    ign: user.ign ?? null,
    avatar: user.avatar ?? null,
    banner: user.banner ?? null,
    profileTheme: user.profileTheme ?? 'violet',
    bio: user.bio ?? null,
    joinedAt: user.createdAt,
    tournamentRegistrations: registrationCount,
    stats,
  }
}

export async function getDashboard(userId) {
  const [registrations, upcomingMatches, recentResults] = await Promise.all([
    TournamentRegistration.find({
      $or: [{ user: userId }, { teamMembers: userId }],
      status: { $ne: 'CANCELLED' },
    })
      .populate('tournament')
      .sort({ createdAt: -1 }),
    Match.find({
      tournament: {
        $in: await TournamentRegistration.distinct('tournament', {
          $or: [{ user: userId }, { teamMembers: userId }],
          status: { $ne: 'CANCELLED' },
        }),
      },
      scheduledAt: { $gte: new Date() },
      status: { $in: ['SCHEDULED', 'LIVE'] },
    })
      .populate('tournament', 'title slug')
      .sort({ scheduledAt: 1 })
      .limit(5),
    MatchResult.find({
      registration: {
        $in: await TournamentRegistration.distinct('_id', {
          user: userId,
          status: { $ne: 'CANCELLED' },
        }),
      },
    })
      .populate('match', 'stage matchNumber scheduledAt')
      .populate('tournament', 'title slug')
      .sort({ createdAt: -1 })
      .limit(5),
  ])

  return {
    joinedTournaments: registrations.length,
    upcomingMatches: upcomingMatches.map((match) => ({
      id: match._id.toString(),
      tournament: match.tournament?.title ?? null,
      tournamentSlug: match.tournament?.slug ?? null,
      stage: match.stage,
      matchNumber: match.matchNumber,
      scheduledAt: match.scheduledAt,
      status: match.status,
    })),
    recentResults: recentResults.map((result) => ({
      id: result._id.toString(),
      tournament: result.tournament?.title ?? null,
      tournamentSlug: result.tournament?.slug ?? null,
      match: result.match?.matchNumber ?? null,
      placement: result.placement,
      kills: result.kills,
      points: result.points,
    })),
  }
}

export async function createTournament(actorId, input) {
  const tournament = await Tournament.create({
    ...input,
    slug: input.slug || slugify(input.title),
    createdBy: actorId,
  })
  await logAction(actorId, 'TOURNAMENT_CREATE', 'Tournament', tournament._id.toString())
  return serializeTournament(tournament)
}

export async function updateTournament(actorId, tournamentId, input) {
  const current = await Tournament.findById(tournamentId)
  if (!current) throw new HttpError(404, 'Tournament not found')

  const startAt = input.startAt ?? current.startAt
  const registrationEndsAt = input.registrationEndsAt ?? current.registrationEndsAt
  if (registrationEndsAt > startAt) {
    throw new HttpError(400, 'Registration end must be before tournament start')
  }

  if (input.maxParticipants !== undefined) {
    const registeredCount = await TournamentRegistration.countDocuments({
      tournament: tournamentId,
      status: 'REGISTERED',
    })
    if (input.maxParticipants < registeredCount) {
      throw new HttpError(409, 'Capacity cannot be lower than the current registered count')
    }
  }
  const tournament = await Tournament.findOneAndUpdate(
    {
      _id: tournamentId,
      ...(input.maxParticipants === undefined
        ? {}
        : {
            $expr: {
              $lte: [{ $ifNull: ['$registeredCount', 0] }, input.maxParticipants],
            },
          }),
    },
    { ...input, ...(input.title ? { slug: input.slug || slugify(input.title) } : {}) },
    { returnDocument: 'after', runValidators: true },
  )
  if (!tournament) {
    throw new HttpError(409, 'Capacity changed; refresh and try again')
  }
  await logAction(actorId, 'TOURNAMENT_UPDATE', 'Tournament', tournament._id.toString())
  return serializeTournament(tournament)
}

export async function deleteTournament(actorId, tournamentId) {
  const tournament = await Tournament.findByIdAndDelete(tournamentId)

  if (!tournament) {
    throw new HttpError(404, 'Tournament not found')
  }

  await Promise.all([
    TournamentRegistration.deleteMany({ tournament: tournamentId }),
    Match.deleteMany({ tournament: tournamentId }),
    MatchResult.deleteMany({ tournament: tournamentId }),
  ])
  await logAction(actorId, 'TOURNAMENT_DELETE', 'Tournament', tournamentId)
  return { message: 'Tournament deleted' }
}

export async function createMatch(actorId, tournamentId, input) {
  const match = await Match.create({ tournament: tournamentId, ...input })
  await logAction(actorId, 'MATCH_CREATE', 'Match', match._id.toString())
  return {
    id: match._id.toString(),
    tournament: tournamentId,
    stage: match.stage,
    matchNumber: match.matchNumber,
    scheduledAt: match.scheduledAt,
    status: match.status,
  }
}

export async function updateMatch(actorId, matchId, input) {
  const match = await Match.findByIdAndUpdate(matchId, input, {
    returnDocument: 'after',
    runValidators: true,
  })

  if (!match) {
    throw new HttpError(404, 'Match not found')
  }

  await logAction(actorId, 'MATCH_UPDATE', 'Match', match._id.toString())
  return {
    id: match._id.toString(),
    status: match.status,
    scheduledAt: match.scheduledAt,
    roomId: match.roomId ?? null,
    roomPassword: match.roomPassword ?? null,
  }
}

export async function saveMatchResults(actorId, matchId, results) {
  const match = await Match.findById(matchId)

  if (!match) {
    throw new HttpError(404, 'Match not found')
  }

  const registrationIds = results.map((result) => result.registrationId)
  const registrations = await TournamentRegistration.find({
    _id: { $in: registrationIds },
    tournament: match.tournament,
    status: 'REGISTERED',
  }).select('_id')

  if (registrations.length !== registrationIds.length) {
    throw new HttpError(400, 'Results can only be saved for registered players in this tournament')
  }

  const operations = results.map((result) =>
    MatchResult.findOneAndUpdate(
      { match: matchId, registration: result.registrationId },
      {
        match: matchId,
        tournament: match.tournament,
        registration: result.registrationId,
        placement: result.placement,
        kills: result.kills,
        points: result.points,
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ),
  )
  await Promise.all(operations)
  await logAction(actorId, 'MATCH_RESULTS_UPDATE', 'Match', matchId)
  return { message: 'Match results saved' }
}

export async function adminOverview() {
  const [tournaments, users, registrations, matches] = await Promise.all([
    Tournament.countDocuments(),
    User.countDocuments(),
    TournamentRegistration.countDocuments({ status: 'REGISTERED' }),
    Match.countDocuments(),
  ])
  return { tournaments, users, registrations, matches }
}

export async function listUsers({ search, role, isActive } = {}) {
  const query = {}

  if (search) {
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    query.$or = [
      { username: { $regex: escapedSearch, $options: 'i' } },
      { email: { $regex: escapedSearch, $options: 'i' } },
    ]
  }

  if (role) {
    query.role = role
  }

  if (typeof isActive === 'boolean') {
    query.isActive = isActive
  }

  const users = await User.find(query).select('+authSessionVersion').sort({ createdAt: -1 })
  return users.map((user) => ({
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    isEmailVerified: user.isEmailVerified,
    displayName: user.displayName,
    createdAt: user.createdAt,
  }))
}

export async function updateUserRole(actorId, userId, role) {
  const user = await User.findByIdAndUpdate(
    userId,
    { role },
    { returnDocument: 'after', runValidators: true },
  )

  if (!user) {
    throw new HttpError(404, 'User not found')
  }

  await logAction(actorId, 'USER_ROLE_UPDATE', 'User', userId, { role })
  return { id: user._id.toString(), role: user.role }
}

export async function updateUserStatus(actorId, userId, isActive) {
  const user = await User.findByIdAndUpdate(
    userId,
    { isActive },
    { returnDocument: 'after', runValidators: true },
  )

  if (!user) {
    throw new HttpError(404, 'User not found')
  }

  await logAction(actorId, 'USER_STATUS_UPDATE', 'User', userId, { isActive })
  return { id: user._id.toString(), isActive: user.isActive }
}

export async function getAuditLogs() {
  const logs = await AuditLog.find()
    .populate('actor', 'username')
    .sort({ createdAt: -1 })
    .limit(100)
  return logs.map((log) => ({
    id: log._id.toString(),
    actor: log.actor?.username ?? 'Unknown',
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    metadata: log.metadata,
    createdAt: log.createdAt,
  }))
}
