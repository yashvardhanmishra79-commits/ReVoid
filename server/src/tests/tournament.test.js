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

  const match = await Match.create({
    tournament: tournament._id,
    stage: 'Main Stage',
    matchNumber: 1,
    scheduledAt: new Date(Date.now() + 86_400_000),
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
