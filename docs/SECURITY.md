# ReVoid Security Baseline

## Current controls

Milestone 1 includes:

- Helmet security headers
- CORS restricted to the configured client URL
- JSON body size limits
- Cookie parsing
- Rate limiting
- Centralized error handling
- Environment validation
- MongoDB startup gating
- Proxy-aware rate limiting
- No secrets in source files or logs

## Proxy trust

`TRUST_PROXY=false` is the default. It must only be changed when the deployment
provider has a known reverse proxy topology.

Acceptable values are:

- A positive hop count
- Comma-separated trusted IP/CIDR values
- Supported named subnet values

`TRUST_PROXY=true` is rejected because trusting every proxy allows client IP
spoofing. Provider-specific proxy addresses or hop counts must be documented
before deployment.

## Environment boundaries

`MONGO_URI` must use the MongoDB URI scheme. `CLIENT_URL` must be an HTTP/HTTPS
origin with no path, query, fragment or credentials. Production frontend builds
require `VITE_API_URL`; server-only variables are never exposed to the client.

## Request handling

Rate limiting runs before body parsing so malformed and oversized requests are
covered. Health and readiness monitoring endpoints are excluded from request
rate limiting. JSON and URL-encoded bodies are limited to 10 KB.

## Required future practices

- Validate every backend input with Zod.
- Enforce authorization on the server for every protected operation.
- Never trust frontend roles or authorization flags.
- Use secure authentication cookies and appropriate lifetime controls.
- Hash passwords with a current, well-reviewed password hashing algorithm.
- Add CSRF protections when cookie authentication requires them.
- Apply least-privilege database credentials.
- Audit sensitive administrative actions.
- Encrypt sensitive data where required and minimize stored personal data.
- Add security-focused tests for authentication and authorization boundaries.

## Authentication controls

- Passwords use Argon2id.
- JWT authentication is stored in HttpOnly cookies.
- JWT verification checks signature, expiration, issuer, audience and session version.
- Authentication fetches the current database user and rejects inactive accounts.
- Role authorization is enforced on the server.
- State-changing requests require signed CSRF tokens.
- CORS is not treated as CSRF protection.
- Password reset and email verification tokens are random, hashed and expiring.
- Reset responses are generic to avoid enumeration.
- Public registration always creates USER role.
- Super Admin provisioning is CLI-only and refuses existing accounts.
- Email provider is disabled by default.
- Resend HTTP delivery is supported through `EMAIL_PROVIDER=resend`.
- Email delivery failures are logged without tokens or personal data.
- Resend requests use an idempotency key to reduce duplicate delivery on retry.
- Registration and forgot-password paths use dummy Argon2/database work and
  fixed minimum elapsed-time work. Perfect constant-time behavior is not claimed.
- Logout increments the per-user authentication session version, invalidating all
  JWT sessions for that user.
- Password change and password reset also increment the session version.
- Existing JWTs cannot bypass email verification when
  `REQUIRE_EMAIL_VERIFICATION=true`.
- Password reset token consumption uses an atomic MongoDB update.
- CSRF tokens contain timestamp and authentication session-version claims.
- CSRF tokens expire and are bound to the current auth session version.
- Registration duplicate responses use a generic 201 response to avoid a direct
  status-based existence oracle. The trade-off is that duplicate UX feedback is
  intentionally generic.
- Password reset known/unknown paths perform dummy Argon2/database work.
  Database and email-provider timing can still differ; perfect constant-time
  behavior is not claimed.
- Logout increments authSessionVersion and invalidates all sessions for the user.
- Password reset token consumption is atomic.
- Email verification policy is enforced in authentication middleware.
- Admin endpoints require database-backed SUPER_ADMIN role.

## Unified player profile

Profile picture/banner uploads use short-lived, user-bound Cloudinary signatures. The API secret is never sent to the browser. Persisted media URLs must use HTTPS, the exact configured `res.cloudinary.com` cloud, the image delivery path, and the current user's `players/{userId}/{avatar|banner}` public-ID suffix. Lookalike hosts, other users' asset paths, unsafe protocols and malformed URLs are rejected server-side. Profile themes are allow-listed.

Tournament registration claims each captain and teammate atomically on the
tournament record. Transaction-capable MongoDB is required in production; the
server refuses to start against a standalone production deployment.

Every account has one unified player profile. FFI and FFM compatibility is a
tournament configuration concern and must never create separate profiles or
authentication accounts.

Profile serialization is explicit and excludes passwordHash,
authSessionVersion, reset tokens, verification tokens and other security fields.

## Cookie and proxy deployment

Host-only cookies are preferred. A parent-domain cookie requires explicit
`ALLOW_COOKIE_DOMAIN=true`, matching auth/CSRF domains, and deployment
documentation. Production cookies must be Secure. SameSite=None requires Secure.

`TRUST_PROXY=false` is the safe default. A deployment-specific hop count or
explicit proxy IP/CIDR list must be verified from authoritative infrastructure
configuration. Do not guess Render's proxy hop count.

Rate limiting is in-memory and per-process. IP-only limits can be bypassed by
distributed IPs. Login keying also uses the normalized identifier when available.

## Email delivery limitations

`EMAIL_PROVIDER=disabled` performs no delivery. `EMAIL_PROVIDER=resend` requires
`EMAIL_API_KEY` and a verified `EMAIL_FROM`. Delivery failures are safe and
generic to authentication flows. A real provider account and sender verification
are required for external delivery verification.

## Production readiness

MongoDB is connected before HTTP traffic is accepted. Readiness returns 503 if
the database is unavailable. Graceful shutdown closes HTTP traffic before
disconnecting MongoDB and is bounded by a timeout.

## Payment restriction

Do not implement real-money collection or payouts until applicable legal and
regulatory requirements have been verified. Payment infrastructure must remain
out of scope until that approval is documented.
