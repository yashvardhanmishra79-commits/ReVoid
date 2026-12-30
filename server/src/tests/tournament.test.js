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
process.env.CLOUDINARY_CLOUD_NAME = 'revoidtest'
process.env.CLOUDINARY_API_KEY = '123456789'
process.env.CLOUDINARY_API_SECRET = 'cloudinary-test-secret'
process.env.CLOUDINARY_AVATAR_UPLOAD_PRESET = 'avatar_signed'
process.env.CLOUDINARY_BANNER_UPLOAD_PRESET = 'banner_signed'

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
const { createTournamentSchema } = await import('../validators/tournamentValidators.js')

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

  const invalidQueryResponse = await fetch(`${baseUrl}/api/v1/tournaments?status=INVALID`)
  assert.equal(invalidQueryResponse.status, 400)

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

  const adminSessionUser = await User.findOne({ username: 'tournament_admin' }).select('+authSessionVersion')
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

test('concurrent re-registration of a cancelled entry reserves only one seat', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' })
  const player = await User.findOne({ username: 'capacity_a' }).select('+authSessionVersion')
  const tournament = await Tournament.create({
    title: 'Re-registration Race',
    slug: 'reregistration-race',
    description: 'A cancelled entry can only be reactivated once.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 2,
    createdBy: admin._id,
  })
  await TournamentRegistration.create({
    tournament: tournament._id,
    user: player._id,
    status: 'CANCELLED',
  })

  const jar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(player)]])
  const csrfToken = await csrfFor(jar)
  const [firstResponse, secondResponse] = await Promise.all([
    request(jar, `/api/v1/tournaments/${tournament._id}/register`, {
      method: 'POST',
      body: {},
      csrfToken,
    }),
    request(jar, `/api/v1/tournaments/${tournament._id}/register`, {
      method: 'POST',
      body: {},
      csrfToken,
    }),
  ])

  assert.deepEqual([firstResponse.status, secondResponse.status].sort(), [201, 409])
  assert.equal((await Tournament.findById(tournament._id)).registeredCount, 1)
  assert.equal(
    await TournamentRegistration.countDocuments({
      tournament: tournament._id,
      user: player._id,
      status: 'REGISTERED',
    }),
    1,
  )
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

test('match result validation rejects inactive registrations and duplicate entries', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' }).select('+authSessionVersion')
  const player = await User.create({
    username: 'inactive_result',
    email: 'inactive.result.player@example.com',
    passwordHash: await hashPassword('StrongPassword123!'),
    displayName: 'Inactive Result Player',
  })
  const tournament = await Tournament.create({
    title: 'Inactive Result Match',
    slug: 'inactive-result-match',
    description: 'An inactive registration cannot receive match results.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 4,
    createdBy: admin._id,
  })
  const match = await Match.create({
    tournament: tournament._id,
    stage: 'Main Stage',
    matchNumber: 1,
    scheduledAt: new Date(Date.now() + 86_400_000),
  })
  const inactiveRegistration = await TournamentRegistration.create({
    tournament: tournament._id,
    user: player._id,
    status: 'WAITLISTED',
  })
  const jar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(admin)]])
  const response = await request(
    jar,
    `/api/v1/tournaments/admin/matches/${match._id}/results`,
    {
      method: 'POST',
      body: {
        results: [
          {
            registrationId: inactiveRegistration._id.toString(),
            placement: 1,
            kills: 3,
            points: 10,
          },
        ],
      },
      csrfToken: await csrfFor(jar),
    },
  )
  assert.equal(response.status, 400)

  const duplicateResult = {
    registrationId: inactiveRegistration._id.toString(),
    placement: 1,
    kills: 3,
    points: 10,
  }
  assert.equal(
    (await import('../validators/tournamentValidators.js')).matchResultsSchema.safeParse({
      results: [duplicateResult, duplicateResult],
    }).success,
    false,
  )
})

test('tournament thumbnails must use the configured Cloudinary account', () => {
  const base = {
    title: 'Thumbnail Validation',
    slug: 'thumbnail-validation',
    description: 'A tournament used to validate thumbnail URL restrictions.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 8,
  }

  assert.equal(createTournamentSchema.safeParse({
    ...base,
    thumbnail: 'https://res.cloudinary.com/revoidtest/image/upload/tournament.webp',
  }).success, true)
  assert.equal(createTournamentSchema.safeParse({
    ...base,
    thumbnail: 'https://res.cloudinary.com/anothercloud/image/upload/tournament.webp',
  }).success, false)
})

test('admin tournament edits preserve registered capacity and schedule order', async () => {
  const admin = await User.findOne({ username: 'tournament_admin' }).select('+authSessionVersion')
  const tournament = await Tournament.create({
    title: 'Admin Lifecycle Integrity',
    slug: 'admin-lifecycle-integrity',
    description: 'Capacity and registration dates remain internally consistent.',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'REGISTRATION_OPEN',
    startAt: new Date(Date.now() + 86_400_000),
    registrationEndsAt: new Date(Date.now() + 43_200_000),
    maxParticipants: 2,
    registeredCount: 2,
    createdBy: admin._id,
  })
  const jar = new Map([[env.AUTH_COOKIE_NAME, issueAuthToken(admin)]])
  const invalidUserQuery = await request(jar, '/api/v1/admin/users?isActive=perhaps')
  assert.equal(invalidUserQuery.status, 400)

  const capacityResponse = await request(
    jar,
    `/api/v1/tournaments/admin/${tournament._id}`,
    {
      method: 'PATCH',
      body: { maxParticipants: 1 },
      csrfToken: await csrfFor(jar),
    },
  )
  assert.equal(capacityResponse.status, 409)

  const invalidScheduleResponse = await request(
    jar,
    `/api/v1/tournaments/admin/${tournament._id}`,
    {
      method: 'PATCH',
      body: { startAt: new Date(Date.now() + 10_000) },
      csrfToken: await csrfFor(jar),
    },
  )
  assert.equal(invalidScheduleResponse.status, 400)
  const unchanged = await Tournament.findById(tournament._id)
  assert.equal(unchanged.maxParticipants, 2)
})
