# ReVoid Architecture

## Current implementation

ReVoid includes authentication, customizable player profiles, tournament
registration, match operations, results, leaderboards and Super Admin workflows.
Real-money payment collection and payouts remain out of scope.

## Client architecture

The React application is organized around reusable UI components and route-level
pages:

- `components/common`: shared application primitives
- `components/layout`: navigation, footer, and application shell
- `components/ui`: reusable design-system components
- `pages`: route-level interfaces
- `routes`: route definitions
- `services`: centralized API access

Milestone 2 now uses AuthContext/AuthProvider/useAuth for session state.
ProtectedRoute and PublicOnlyRoute prepare route protection. Auth API calls use
Axios with credentials and a signed CSRF token.

## Server architecture

The server separates configuration, HTTP setup, routes, controllers, middleware,
and utilities:

- `config`: environment validation and database connection
- `controllers`: thin HTTP response handlers
- `middleware`: not-found and centralized error handling
- `routes`: API route composition
- `utils`: focused helpers

The HTTP server is created only after MongoDB connects. The server registers
explicit HTTP listen-error handling and performs bounded graceful shutdown.

Future domain modules should place business logic in services and keep controllers
thin. Models, validators, jobs, sockets, and tests will be added as their
corresponding milestones require them.

Authentication services contain account, password, reset and verification logic.
Controllers remain thin and only handle HTTP concerns.

## Route loading

Route-level React pages are loaded with `React.lazy` and `Suspense`. Shared layout
components remain eager so the navigation and page shell are available
immediately.

## API versioning

The current API namespace is `/api/v1`. Future API routes should remain under
versioned prefixes to preserve compatibility.

## Reliability behavior

- `/api/v1/health` is a liveness endpoint and always reports process liveness.
- `/api/v1/ready` is a readiness endpoint and returns 503 unless MongoDB is
  connected.
- MongoDB connection failures stop HTTP startup.
- MongoDB disconnections after startup are reflected by readiness.
- Graceful shutdown closes HTTP traffic before disconnecting MongoDB.

## Mobile-first architecture

Responsive behavior is a permanent requirement, not a later enhancement.
Components must support 320px viewport widths and the required viewport matrix
documented in the README. Dashboard sidebars use mobile drawers, narrow tables
adapt to small screens, and interactive components must remain keyboard
accessible.

## Authentication architecture

- One User model supports one unified player profile.
- Passwords are hashed with Argon2id.
- JWTs are signed and verified with issuer, audience, expiration and session version.
- JWTs are stored only in HttpOnly cookies.
- `authenticate` fetches the current database user and rejects inactive accounts.
- `requireRole` performs server-side role authorization.
- A signed double-submit CSRF token protects state-changing requests.
- Password reset and email verification tokens are random, hashed in MongoDB,
  expiring and single-use.
- Email delivery uses a disabled-by-default abstraction.
- Super Admin provisioning is a controlled CLI process.
- Logout increments authSessionVersion, invalidating all JWT sessions for that user.
- Password change and reset increment authSessionVersion.
- Password reset token consumption is atomic.
- Email verification policy is enforced in authenticate.
- CSRF tokens are expiring and session-version bound for authenticated routes.
- Tournament domain uses Tournament, TournamentRegistration, Match,
  MatchResult and AuditLog models.
- Public tournament routes use real database data.
- Super Admin tournament routes require database-backed role authorization.
- Tournament registration supports SOLO, DUO, SQUAD and CLASH_SQUAD.
- FFI/FFM compatibility is stored per tournament as FFI, FFM or BOTH.
- Dashboard is authenticated-only.
- Admin is SUPER_ADMIN-only in frontend routing and backend role middleware.
- `/api/v1/admin/me` is a real role-authorized backend endpoint.
- Unified player profile reads come from `/auth/me`; updates use `/users/me`.
- Profile media uses short-lived Cloudinary signed-upload signatures; only HTTPS image URLs are persisted.
- Player appearance includes avatar, banner, bio and an allow-listed accent theme.

## Planned modules

- Authentication and authorization
- Player profiles
- Tournament configuration and registration
- Match management and results
- Leaderboards
- Administrative controls
- Approved payment infrastructure

The modules above are implemented unless explicitly identified as future or
out-of-scope functionality. Payment infrastructure remains a future module.
