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
- Resend email delivery is supported; production startup rejects disabled email delivery.
- Cloudinary upload signatures are generated server-side for the authenticated player; the API secret is never sent to the browser.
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

## Profile media

Avatar and banner uploads use signed Cloudinary upload parameters. The API signs only a server-selected signed upload preset, timestamp and per-user public ID. Each preset fixes its folder, accepted image formats, size limit and transformation. The client cannot choose another user's public ID or override preset policy. Cloudinary must enforce image-only formats and a 5 MB upload limit through account/upload-preset restrictions; browser-side checks are not a security boundary.

## Unified player profile

Every account has one unified player profile. FFI and FFM compatibility is a
tournament configuration concern and must never create separate profiles or
authentication accounts.

## Cookie and proxy deployment

Host-only cookies are preferred. A parent-domain cookie requires explicit
`ALLOW_COOKIE_DOMAIN=true`, matching auth/CSRF domains, and deployment
documentation. Production cookies must be Secure. SameSite=None requires Secure.

`TRUST_PROXY=false` is the safe default. A deployment-specific hop count or
explicit proxy IP/CIDR list must be verified from authoritative infrastructure
configuration. Do not guess Render's proxy hop count.

Rate limiting is in-memory and per-process. IP-only limits can be bypassed by
distributed IPs. Login keying also uses the normalized identifier when available.

## Production readiness

MongoDB is connected before HTTP traffic is accepted. Readiness returns 503 if
the database is unavailable. Graceful shutdown closes HTTP traffic before
disconnecting MongoDB and is bounded by a timeout.

Registration returns the same generic response for new and duplicate accounts and does not issue an authenticated session. Players sign in after registration. This avoids exposing account existence through response fields or auth cookies.

## Payment restriction

Do not implement real-money collection or payouts until applicable legal and
regulatory requirements have been verified. Payment infrastructure must remain
out of scope until that approval is documented.
