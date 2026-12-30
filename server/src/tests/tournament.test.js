import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

process.env.NODE_ENV = 'test'
process.env.PORT = '4400'
process.env.MONGO_URI = `mongodb://127.0.0.1:27017/revoid_tournament_test_${process.pid}`
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.TRUST_PROXY = 'false'
process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters'
process.env.CSRF_SECRET = 'test-csrf-secret-at-least-32-characters'
process.env.AUTH_COOKIE_SECURE = 'false'
process.env.CSRF_COOKIE_SECURE = 'false'
process.env.AUTH_COOKIE_SAME_SITE = 'lax'
process.env.CSRF_COOKIE_SAME_SITE = 'lax'

const { default: app } = await import('../app.js')
const { default: User } = await import('../models/User.js')
const { default: Tournament } = await import('../models/Tournament.js')
const { default: TournamentRegistration } = await import('../models/TournamentRegistration.js')
const { default: Match } = await import('../models/Match.js')
const { default: MatchResult } = await import('../models/MatchResult.js')
const { connectDatabase, disconnectDatabase } = await import('../config/database.js')
const { env } = await import('../config/env.js')
const { hashPassword } = await import('../services/passwordService.js')
const { issueAuthToken } = await import('../services/tokenService.js')
const { createCsrfToken } = await import('../services/csrfService.js')

let server
let baseUrl

function cookieHeader(jar) {
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ')
}

function updateCookieJar(jar, response) {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean)

  for (const cookie of setCookies) {
    const pair = cookie.split(';', 1)[0]
    const separator = pair.indexOf('=')
    const name = pair.slice(0, separator)
    const value = pair.slice(separator + 1)
    if (value) {
      jar.set(name, value)
    } else {
      jar.delete(name)
    }
  }
}

async function request(jar, path, { method = 'GET', body, csrfToken } = {}) {
  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (csrfToken) {
    headers[env.CSRF_HEADER_NAME] = csrfToken
  }
  const cookies = cookieHeader(jar)
  if (cookies) {
    headers.Cookie = cookies
  }
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  updateCookieJar(jar, response)
  return response
}

async function csrfFor(jar) {
  const authCookie = jar.get(env.AUTH_COOKIE_NAME)
  if (authCookie) {
    const payload = JSON.parse(Buffer.from(authCookie.split('.')[1], 'base64url').toString('utf8'))
    const token = createCsrfToken(payload.tokenVersion)
    jar.set(env.CSRF_COOKIE_NAME, token)
    return token
  }
  const response = await request(jar, '/api/v1/auth/csrf')
  const body = await response.json()
  return body.csrfToken
}

before(async () => {
  await connectDatabase()
  await Promise.all([
    User.deleteMany({}),
    Tournament.deleteMany({}),
    TournamentRegistration.deleteMany({}),
    Match.deleteMany({}),
    MatchResult.deleteMany({}),
  ])

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }
      resolve()
    })
  })
  await Promise.all([
    User.deleteMany({}),
    Tournament.deleteMany({}),
    TournamentRegistration.deleteMany({}),
    Match.deleteMany({}),
    MatchResult.deleteMany({}),
  ])
  await disconnectDatabase()
})

test('public tournament discovery, registration, matches and leaderboard', async () => {
  const passwordHash = await hashPassword('StrongPassword123!')
  const admin = await User.create({
    username: 'tournament_admin',
    email: 'tournament.admin@example.com',
    passwordHash,
    displayName: 'Tournament Admin',
    role: 'SUPER_ADMIN',
    isEmailVerified: true,
  })
  const player = await User.create({
    username: 'tournament_player',
    email: 'tournament.player@example.com',
    passwordHash,
    displayName: 'Tournament Player',
    isEmailVerified: true,
  })

  const tournament = await Tournament.create({
    title: 'Test Open',
    slug: 'test-open',
    description: 'A test tournament.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 64,
    entryFee: 0,
    createdBy: admin._id,
  })

  const listResponse = await fetch(`${baseUrl}/api/v1/tournaments`)
  assert.equal(listResponse.status, 200)
  const listBody = await listResponse.json()
  assert.equal(listBody.tournaments[0].slug, 'test-open')

  const detailResponse = await fetch(`${baseUrl}/api/v1/tournaments/test-open`)
  assert.equal(detailResponse.status, 200)

  const playerJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(player)]])
  const csrfToken = await csrfFor(playerJar)
  const registerResponse = await request(
    playerJar,
    `/api/v1/tournaments/${tournament._id}/register`,
    {
      method: 'POST',
      body: {},
      csrfToken,
    },
  )
  assert.equal(registerResponse.status, 201)

  const duplicateResponse = await request(
    playerJar,
    `/api/v1/tournaments/${tournament._id}/register`,
    {
      method: 'POST',
      body: {},
      csrfToken: await csrfFor(playerJar),
    },
  )
  assert.equal(duplicateResponse.status, 409)

  const publicParticipantsResponse = await fetch(
    `${baseUrl}/api/v1/tournaments/${tournament._id}/participants`,
  )
  assert.equal(publicParticipantsResponse.status, 200)
  const publicParticipantsBody = await publicParticipantsResponse.json()
  assert.equal(publicParticipantsBody.participants[0].user.username, 'tournament_player')
  assert.equal('freeFireUid' in publicParticipantsBody.participants[0].user, false)

  const privateRegistrationsResponse = await fetch(
    `${baseUrl}/api/v1/tournaments/${tournament._id}/registrations`,
  )
  assert.equal(privateRegistrationsResponse.status, 401)

  const adminRegistrationJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(admin)]])
  const adminRegistrationsResponse = await request(
    adminRegistrationJar,
    `/api/v1/tournaments/${tournament._id}/registrations`,
  )
  assert.equal(adminRegistrationsResponse.status, 200)

  const match = await Match.create({
    tournament: tournament._id,
    stage: 'Main Stage',
    matchNumber: 1,
    scheduledAt: new Date(Date.now() + 86_400_000),
    roomId: 'room-secret',
    roomPassword: 'password-secret',
  })
  const registration = await TournamentRegistration.findOne({
    tournament: tournament._id,
    user: player._id,
  })
  await MatchResult.create({
    match: match._id,
    tournament: tournament._id,
    registration: registration._id,
    placement: 1,
    kills: 5,
    points: 20,
  })

  const publicMatchesResponse = await fetch(
    `${baseUrl}/api/v1/tournaments/${tournament._id}/matches`,
  )
  assert.equal(publicMatchesResponse.status, 200)
  const publicMatchesBody = await publicMatchesResponse.json()
  assert.equal(publicMatchesBody.matches[0].roomId, null)
  assert.equal(publicMatchesBody.matches[0].roomPassword, null)

  const participantMatchesResponse = await request(
    playerJar,
    `/api/v1/tournaments/${tournament._id}/matches`,
  )
  assert.equal(participantMatchesResponse.status, 200)
  const participantMatchesBody = await participantMatchesResponse.json()
  assert.equal(participantMatchesBody.matches[0].roomId, 'room-secret')
  assert.equal(participantMatchesBody.matches[0].roomPassword, 'password-secret')

  const adminJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(admin)]])
  const adminMatchesResponse = await request(
    adminJar,
    `/api/v1/tournaments/${tournament._id}/matches`,
  )
  assert.equal(adminMatchesResponse.status, 200)
  const adminMatchesBody = await adminMatchesResponse.json()
  assert.equal(adminMatchesBody.matches[0].roomId, 'room-secret')
  assert.equal(adminMatchesBody.matches[0].roomPassword, 'password-secret')
  assert.deepEqual(adminMatchesBody.matches[0].results, [
    {
      registrationId: registration._id.toString(),
      participant: 'Tournament Player',
      placement: 1,
      kills: 5,
      points: 20,
    },
  ])
  assert.equal('results' in publicMatchesBody.matches[0], false)

  const leaderboardResponse = await fetch(
    `${baseUrl}/api/v1/tournaments/${tournament._id}/leaderboard`,
  )
  assert.equal(leaderboardResponse.status, 200)
  const leaderboardBody = await leaderboardResponse.json()
  assert.equal(leaderboardBody.standings[0].username, 'tournament_player')

  const playerResponse = await fetch(`${baseUrl}/api/v1/tournaments/player/tournament_player`)
  assert.equal(playerResponse.status, 200)
  const playerBody = await playerResponse.json()
  assert.equal(playerBody.player.stats.points, 20)
})

test('draft and cancelled tournaments are hidden from public APIs', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' })
  const draft = await Tournament.create({
    title: 'Draft Hidden',
    slug: 'draft-hidden',
    description: 'Draft tournament.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'DRAFT',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 64,
    createdBy: admin._id,
  })
  const cancelled = await Tournament.create({
    title: 'Cancelled Hidden',
    slug: 'cancelled-hidden',
    description: 'Cancelled tournament.',
    gameCompatibility: 'FFM',
    mode: 'SOLO',
    status: 'CANCELLED',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 64,
    createdBy: admin._id,
  })

  const listResponse = await fetch(`${baseUrl}/api/v1/tournaments`)
  const listBody = await listResponse.json()
  assert.equal(
    listBody.tournaments.some((item) => item.id === draft._id.toString()),
    false,
  )
  assert.equal(
    listBody.tournaments.some((item) => item.id === cancelled._id.toString()),
    false,
  )

  const detailResponse = await fetch(`${baseUrl}/api/v1/tournaments/draft-hidden`)
  assert.equal(detailResponse.status, 404)

  const registrationsResponse = await fetch(
    `${baseUrl}/api/v1/tournaments/${cancelled._id}/registrations`,
  )
  assert.equal(registrationsResponse.status, 401)

  const matchesResponse = await fetch(`${baseUrl}/api/v1/tournaments/${draft._id}/matches`)
  assert.equal(matchesResponse.status, 404)

  const leaderboardResponse = await fetch(
    `${baseUrl}/api/v1/tournaments/${cancelled._id}/leaderboard`,
  )
  assert.equal(leaderboardResponse.status, 404)
})

test('admins can manage matches for hidden tournaments while players cannot perform match operations', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' }).select('+authSessionVersion')
  const player = await User.findOne({ username: 'tournament_player' }).select('+authSessionVersion')
  const draft = await Tournament.create({
    title: 'Match Admin Draft',
    slug: 'match-admin-draft',
    description: 'A draft tournament for authorized match management.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'DRAFT',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 12,
    createdBy: admin._id,
  })
  const adminJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(admin)]])
  const playerJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(player)]])

  const createResponse = await request(adminJar, `/api/v1/tournaments/admin/${draft._id}/matches`, {
    method: 'POST',
    body: {
      stage: 'Opening round',
      matchNumber: 1,
      scheduledAt: new Date(Date.now() + 90_000_000),
    },
    csrfToken: await csrfFor(adminJar),
  })
  assert.equal(createResponse.status, 201)
  const createdMatch = (await createResponse.json()).match

  const adminMatchesResponse = await request(adminJar, `/api/v1/tournaments/${draft._id}/matches`)
  assert.equal(adminMatchesResponse.status, 200)
  assert.equal((await adminMatchesResponse.json()).matches[0].id, createdMatch.id)

  const playerReadResponse = await request(playerJar, `/api/v1/tournaments/${draft._id}/matches`)
  assert.equal(playerReadResponse.status, 404)
  const playerCreateResponse = await request(
    playerJar,
    `/api/v1/tournaments/admin/${draft._id}/matches`,
    {
      method: 'POST',
      body: {
        stage: 'Opening round',
        matchNumber: 2,
        scheduledAt: new Date(Date.now() + 90_000_000),
      },
      csrfToken: await csrfFor(playerJar),
    },
  )
  assert.equal(playerCreateResponse.status, 403)
  const playerUpdateResponse = await request(
    playerJar,
    `/api/v1/tournaments/admin/matches/${createdMatch.id}`,
    {
      method: 'PATCH',
      body: { status: 'LIVE' },
      csrfToken: await csrfFor(playerJar),
    },
  )
  assert.equal(playerUpdateResponse.status, 403)
  const playerResultsResponse = await request(
    playerJar,
    `/api/v1/tournaments/admin/matches/${createdMatch.id}/results`,
    {
      method: 'POST',
      body: {
        results: [
          { registrationId: '507f1f77bcf86cd799439011', placement: 1, kills: 0, points: 0 },
        ],
      },
      csrfToken: await csrfFor(playerJar),
    },
  )
  assert.equal(playerResultsResponse.status, 403)
})

test('public All includes Upcoming and other published statuses without exposing hidden statuses', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' })
  const now = Date.now()
  const fixtures = [
    { status: 'UPCOMING', gameCompatibility: 'FFI', mode: 'SOLO' },
    { status: 'REGISTRATION_OPEN', gameCompatibility: 'FFM', mode: 'SOLO' },
    { status: 'ONGOING', gameCompatibility: 'BOTH', mode: 'SOLO' },
    { status: 'COMPLETED', gameCompatibility: 'FFI', mode: 'DUO' },
    { status: 'DRAFT', gameCompatibility: 'FFI', mode: 'SOLO' },
    { status: 'CANCELLED', gameCompatibility: 'FFI', mode: 'SOLO' },
  ]
  const tournaments = await Promise.all(
    fixtures.map((fixture, index) =>
      Tournament.create({
        title: `Lifecycle Filter ${fixture.status}`,
        slug: `lifecycle-filter-${fixture.status.toLowerCase()}`,
        description: `Lifecycle filter fixture for ${fixture.status}.`,
        ...fixture,
        startAt: new Date(now + (index + 1) * 3_600_000),
        registrationEndsAt: new Date(now + (index + 1) * 3_600_000 - 1_800_000),
        maxParticipants: 24,
        createdBy: admin._id,
      }),
    ),
  )

  const allResponse = await fetch(`${baseUrl}/api/v1/tournaments?status=&gameCompatibility=&mode=`)
  assert.equal(allResponse.status, 200)
  const allItems = (await allResponse.json()).tournaments.filter((item) =>
    item.title.startsWith('Lifecycle Filter '),
  )
  assert.deepEqual(allItems.map((item) => item.status).sort(), [
    'COMPLETED',
    'ONGOING',
    'REGISTRATION_OPEN',
    'UPCOMING',
  ])
  assert.ok(allItems.some((item) => item.id === tournaments[0]._id.toString()))
  assert.equal(
    allItems.some((item) => item.status === 'DRAFT'),
    false,
  )
  assert.equal(
    allItems.some((item) => item.status === 'CANCELLED'),
    false,
  )

  const upcomingResponse = await fetch(
    `${baseUrl}/api/v1/tournaments?status=UPCOMING&gameCompatibility=&mode=`,
  )
  const upcomingItems = (await upcomingResponse.json()).tournaments.filter((item) =>
    item.title.startsWith('Lifecycle Filter '),
  )
  assert.equal(upcomingResponse.status, 200)
  assert.deepEqual(
    upcomingItems.map((item) => item.id),
    [tournaments[0]._id.toString()],
  )

  const completedResponse = await fetch(`${baseUrl}/api/v1/tournaments?status=COMPLETED`)
  const completedItems = (await completedResponse.json()).tournaments.filter((item) =>
    item.title.startsWith('Lifecycle Filter '),
  )
  assert.equal(completedResponse.status, 200)
  assert.deepEqual(
    completedItems.map((item) => item.id),
    [tournaments[3]._id.toString()],
  )

  const combinedResponse = await fetch(
    `${baseUrl}/api/v1/tournaments?search=Lifecycle%20Filter%20Upcoming&status=UPCOMING&gameCompatibility=FFI&mode=SOLO`,
  )
  const combinedItems = (await combinedResponse.json()).tournaments
  assert.equal(combinedResponse.status, 200)
  assert.deepEqual(
    combinedItems.map((item) => item.id),
    [tournaments[0]._id.toString()],
  )

  const secondPageResponse = await fetch(`${baseUrl}/api/v1/tournaments?limit=2&page=2`)
  const secondPageItems = (await secondPageResponse.json()).tournaments
  assert.equal(secondPageResponse.status, 200)
  assert.equal(secondPageItems.length, 2)
})

test('Super Admin can inspect and manage draft/cancelled tournaments while public filters stay constrained', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' }).select('+authSessionVersion')
  const draft = await Tournament.create({
    title: 'Admin Draft',
    slug: 'admin-draft',
    description: 'Tournament managed from the admin dashboard.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'DRAFT',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 12,
    createdBy: admin._id,
  })
  const cancelled = await Tournament.create({
    title: 'Admin Cancelled',
    slug: 'admin-cancelled',
    description: 'Cancelled tournaments remain manageable.',
    gameCompatibility: 'FFM',
    mode: 'SOLO',
    status: 'CANCELLED',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 12,
    createdBy: admin._id,
  })
  const adminJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(admin)]])

  const adminList = await request(adminJar, '/api/v1/tournaments/admin')
  assert.equal(adminList.status, 200)
  const adminItems = (await adminList.json()).tournaments
  assert.ok(adminItems.some((item) => item.id === draft._id.toString()))
  assert.ok(adminItems.some((item) => item.id === cancelled._id.toString()))

  const draftRegistrations = await request(
    adminJar,
    `/api/v1/tournaments/${draft._id}/registrations`,
  )
  assert.equal(draftRegistrations.status, 200)

  const invalidTransition = await request(adminJar, `/api/v1/tournaments/admin/${draft._id}`, {
    method: 'PATCH',
    body: { status: 'COMPLETED' },
    csrfToken: await csrfFor(adminJar),
  })
  assert.equal(invalidTransition.status, 409)

  const publishDraft = await request(adminJar, `/api/v1/tournaments/admin/${draft._id}`, {
    method: 'PATCH',
    body: { status: 'UPCOMING' },
    csrfToken: await csrfFor(adminJar),
  })
  assert.equal(publishDraft.status, 200)

  const invalidPublicFilter = await fetch(`${baseUrl}/api/v1/tournaments?status[$ne]=DRAFT`)
  assert.equal(invalidPublicFilter.status, 400)
  const invalidIdentifier = await fetch(`${baseUrl}/api/v1/tournaments/not-an-id/participants`)
  assert.equal(invalidIdentifier.status, 400)
  const excessiveLimit = await fetch(`${baseUrl}/api/v1/tournaments?limit=1000`)
  assert.equal(excessiveLimit.status, 400)
})

test('capacity reservation races allow only maxParticipants registered', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' })
  const tournament = await Tournament.create({
    title: 'Capacity Race',
    slug: 'capacity-race',
    description: 'Capacity race tournament.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 1,
    createdBy: admin._id,
  })
  const passwordHash = await hashPassword('StrongPassword123!')
  const playerA = await User.create({
    username: 'capacity_a',
    email: 'capacity.a@example.com',
    passwordHash,
    displayName: 'Capacity A',
    isEmailVerified: true,
  })
  const playerB = await User.create({
    username: 'capacity_b',
    email: 'capacity.b@example.com',
    passwordHash,
    displayName: 'Capacity B',
    isEmailVerified: true,
  })
  const jarA = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(playerA)]])
  const jarB = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(playerB)]])
  const csrfA = await csrfFor(jarA)
  const csrfB = await csrfFor(jarB)

  const [responseA, responseB] = await Promise.all([
    request(jarA, `/api/v1/tournaments/${tournament._id}/register`, {
      method: 'POST',
      body: {},
      csrfToken: csrfA,
    }),
    request(jarB, `/api/v1/tournaments/${tournament._id}/register`, {
      method: 'POST',
      body: {},
      csrfToken: csrfB,
    }),
  ])

  assert.equal(responseA.status, 201)
  assert.equal(responseB.status, 201)
  const bodyA = await responseA.json()
  const bodyB = await responseB.json()
  assert.deepEqual([bodyA.registration.status, bodyB.registration.status].sort(), [
    'REGISTERED',
    'WAITLISTED',
  ])
  const registeredJar = bodyA.registration.status === 'REGISTERED' ? jarA : jarB
  const registeredPlayer = bodyA.registration.status === 'REGISTERED' ? playerA : playerB
  const waitlistedRegistration = await TournamentRegistration.findOne({
    tournament: tournament._id,
    status: 'WAITLISTED',
  })
  assert.ok(waitlistedRegistration)
  assert.equal((await Tournament.findById(tournament._id)).registeredCount, 1)

  const cancelResponse = await request(
    registeredJar,
    '/api/v1/tournaments/' + tournament._id + '/register',
    { method: 'DELETE', csrfToken: await csrfFor(registeredJar) },
  )
  assert.equal(cancelResponse.status, 200)
  assert.equal((await Tournament.findById(tournament._id)).registeredCount, 0)
  const afterCancellation = await Tournament.findById(tournament._id).select(
    '+participantIds +activeRegistrationIds',
  )
  assert.equal(
    afterCancellation.participantIds.some((id) => id.equals(registeredPlayer._id)),
    false,
  )
  assert.equal(afterCancellation.activeRegistrationIds.length, 1)

  const adminSessionUser = await User.findOne({ username: 'tournament_admin' }).select(
    '+authSessionVersion',
  )
  const adminJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(adminSessionUser)]])
  const promoteResponse = await request(
    adminJar,
    '/api/v1/tournaments/admin/registrations/' + waitlistedRegistration._id + '/status',
    {
      method: 'PATCH',
      body: { status: 'REGISTERED' },
      csrfToken: await csrfFor(adminJar),
    },
  )
  assert.equal(promoteResponse.status, 200)
  assert.equal((await Tournament.findById(tournament._id)).registeredCount, 1)
})

test('concurrent team registrations cannot claim the same teammate', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' })
  const passwordHash = await hashPassword('StrongPassword123!')
  const players = await User.create([
    {
      username: 'race_captain_a',
      email: 'race.a@example.com',
      passwordHash,
      displayName: 'Race A',
      isEmailVerified: true,
    },
    {
      username: 'race_captain_b',
      email: 'race.b@example.com',
      passwordHash,
      displayName: 'Race B',
      isEmailVerified: true,
    },
    {
      username: 'race_teammate',
      email: 'race.team@example.com',
      passwordHash,
      displayName: 'Race Teammate',
      isEmailVerified: true,
    },
  ])
  const tournament = await Tournament.create({
    title: 'Team Claim Race',
    slug: 'team-claim-race',
    description: 'Concurrent team member uniqueness test.',
    gameCompatibility: 'FFI',
    mode: 'DUO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 8,
    createdBy: admin._id,
  })
  const jars = players
    .slice(0, 2)
    .map((player) => new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(player)]]))
  const responses = await Promise.all(
    jars.map((jar, index) =>
      csrfFor(jar).then((csrfToken) =>
        request(jar, `/api/v1/tournaments/${tournament._id}/register`, {
          method: 'POST',
          body: {
            teamName: `Race team ${index}`,
            teamMembers: ['race_teammate'],
          },
          csrfToken,
        }),
      ),
    ),
  )
  assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409])
  assert.equal(await TournamentRegistration.countDocuments({ tournament: tournament._id }), 1)
  const savedTournament = await Tournament.findById(tournament._id).select('+participantIds')
  assert.equal(savedTournament.registeredCount, 1)
  assert.equal(savedTournament.participantIds.length, 2)
})

test('team registration validation rejects missing team name, duplicate teammates and self', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' })
  const player = await User.findOne({ username: 'tournament_player' }).select('+authSessionVersion')
  const teammate = await User.findOne({ username: 'capacity_a' })
  const tournament = await Tournament.create({
    title: 'Duo Validation',
    slug: 'duo-validation',
    description: 'Duo validation tournament.',
    gameCompatibility: 'FFI',
    mode: 'DUO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 64,
    createdBy: admin._id,
  })
  const jar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(player)]])
  const csrfToken = await csrfFor(jar)

  const missingTeamResponse = await request(jar, `/api/v1/tournaments/${tournament._id}/register`, {
    method: 'POST',
    body: { teamMembers: [teammate.username] },
    csrfToken,
  })
  assert.equal(missingTeamResponse.status, 400)

  const duplicateTeamResponse = await request(
    jar,
    `/api/v1/tournaments/${tournament._id}/register`,
    {
      method: 'POST',
      body: {
        teamName: 'Duplicate',
        teamMembers: [teammate.username, teammate.username],
      },
      csrfToken: await csrfFor(jar),
    },
  )
  assert.equal(duplicateTeamResponse.status, 400)

  const selfTeamResponse = await request(jar, `/api/v1/tournaments/${tournament._id}/register`, {
    method: 'POST',
    body: {
      teamName: 'Self',
      teamMembers: [player.username],
    },
    csrfToken: await csrfFor(jar),
  })
  assert.equal(selfTeamResponse.status, 400)
})

test('match results reject registrations from another tournament', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' }).select('+authSessionVersion')
  const player = await User.findOne({ username: 'tournament_player' })
  const firstTournament = await Tournament.findOne({ slug: 'test-open' })
  const secondTournament = await Tournament.create({
    title: 'Second Tournament',
    slug: 'second-tournament',
    description: 'Second tournament for ownership test.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 64,
    createdBy: admin._id,
  })
  const wrongRegistration = await TournamentRegistration.create({
    tournament: secondTournament._id,
    user: player._id,
    status: 'REGISTERED',
  })
  const match = await Match.findOne({ tournament: firstTournament._id })
  const adminJar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(admin)]])
  const csrfToken = await csrfFor(adminJar)
  const response = await request(
    adminJar,
    `/api/v1/tournaments/admin/matches/${match._id}/results`,
    {
      method: 'POST',
      body: {
        results: [
          {
            registrationId: wrongRegistration._id.toString(),
            placement: 1,
            kills: 5,
            points: 20,
          },
        ],
      },
      csrfToken,
    },
  )

  assert.equal(response.status, 400)
})
