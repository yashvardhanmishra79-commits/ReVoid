# ReVoid API

## Current API

All API routes use the `/api/v1` prefix.

### Liveness check

```http
GET /api/v1/health
```

Response:

```json
{
  "success": true,
  "message": "ReVoid API is running",
  "database": "connected"
}
```

The database field can also reflect `connecting`, `disconnected`, or
`disconnecting` according to the Mongoose connection state.

The liveness endpoint returns HTTP 200 while the process is running. It does not
indicate that the application is ready to serve database-backed requests.

### Readiness check

```http
GET /api/v1/ready
```

When MongoDB is connected:

```json
{
  "success": true,
  "message": "ReVoid API is ready",
  "database": "connected"
}
```

When MongoDB is unavailable:

```http
HTTP/1.1 503 Service Unavailable
```

```json
{
  "success": false,
  "message": "ReVoid API is not ready",
  "database": "disconnected"
}
```

The database field reflects Mongoose connection state without exposing a URI,
credentials or internal exception details.

## Error format

The centralized error middleware returns:

```json
{
  "success": false,
  "message": "Error description"
}
```

Malformed JSON receives a `400` response. Unknown routes receive a `404` response.
Internal errors are logged without exposing sensitive details to clients.
Oversized request bodies receive a `413` response.

## Authentication endpoints

### Registration and login

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET /api/v1/auth/csrf`

Registration accepts username, email, password and confirmPassword. It creates
USER role only. Login accepts identifier and password; identifier can be email or
username. Authentication cookies are HttpOnly.

Duplicate registration attempts return a generic HTTP 201 response without
creating an auth session. This intentionally avoids a direct status-based
existence oracle, but duplicate UX feedback is generic.

## Tournament endpoints

- `GET /api/v1/tournaments`
- `GET /api/v1/tournaments/admin` (Super Admin; includes every lifecycle status)
- `GET /api/v1/tournaments/:slug`
- `GET /api/v1/tournaments/:id/registrations`
- `GET /api/v1/tournaments/:id/matches`
- `GET /api/v1/tournaments/:id/leaderboard`
- `POST /api/v1/tournaments/:id/register`
- `DELETE /api/v1/tournaments/:id/register`
- `GET /api/v1/tournaments/my-tournaments`
- `GET /api/v1/tournaments/dashboard/me`
- `GET /api/v1/tournaments/player/:username`
- `GET /api/v1/leaderboards`

## Super Admin tournament endpoints

- `POST /api/v1/tournaments/admin`
- `PATCH /api/v1/tournaments/admin/:id`
- `DELETE /api/v1/tournaments/admin/:id`
- `POST /api/v1/tournaments/admin/:id/matches`
- `PATCH /api/v1/tournaments/admin/matches/:id`
- `POST /api/v1/tournaments/admin/matches/:id/results`
- `PATCH /api/v1/tournaments/admin/registrations/:id/status`
- `GET /api/v1/admin/overview`
- `GET /api/v1/admin/users`
- `PATCH /api/v1/admin/users/:id/role`
- `PATCH /api/v1/admin/users/:id/status`
- `GET /api/v1/admin/audit`

### Profile and password

- `PATCH /api/v1/users/me`
- `PATCH /api/v1/auth/change-password`

Profile updates are strict and allow only displayName, ign, freeFireUid, avatar
and bio. Role and email changes are rejected.

### Role-authorized admin session

- `GET /api/v1/admin/me`

Requires authentication and the database-backed `SUPER_ADMIN` role. Returns safe
current-user fields only.

### Password reset

- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`

Forgot-password responses are intentionally generic. Reset tokens are random,
hashed in MongoDB and expire. Reuse is rejected.

### Email verification

- `POST /api/v1/auth/email-verification/request`
- `POST /api/v1/auth/verify-email`

Email verification is architecture-only while `EMAIL_PROVIDER=disabled`.

## CSRF

State-changing auth and profile requests require:

- CSRF cookie
- `X-CSRF-Token` header matching the signed cookie token

The frontend obtains a token from `GET /api/v1/auth/csrf`.

CSRF tokens contain a timestamp and authentication session-version claim.
They expire after `CSRF_TOKEN_TTL_MS` and are bound to the current auth session
when used by authenticated routes. Login/register/forgot/reset/verify endpoints
use an unbound pre-authentication token. Authentication state changes rotate
the token.

Tournament discovery accepts bounded `search`, `status`, `gameCompatibility`,
`mode`, `page`, and `limit` query values. Super Admin tournament and user lists
also accept bounded `page` and `limit` values. Invalid enum values, unknown query
keys, and limits above 100 return HTTP 400.
