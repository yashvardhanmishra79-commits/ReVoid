# ReVoid

ReVoid is a production-oriented esports tournament platform for Free Fire India (FFI),
Free Fire MAX (FFM), and configurable tournament formats.

## Milestone 2 status

This repository contains the project foundation and authentication/user-account foundation:

- React + Vite frontend with Tailwind CSS and initial routes
- Express + Mongoose backend with environment validation, liveness and readiness
- Shared root development scripts
- ESLint, accessibility linting, Prettier and Node test configuration
- Architecture and security documentation
- Secure HttpOnly JWT cookie authentication
- Unified player profile with custom avatar, banner, bio, game identity and selectable accent theme
- Password change and reset architecture
- Resend email delivery for password reset and email verification (requires provider credentials)
- CSRF protection
- Controlled Super Admin provisioning

Tournament registration, payments, match management, results,
leaderboards, and tournament administrative business logic are intentionally not implemented.

## Technology stack

### Frontend

- React with Vite
- JavaScript ES modules
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React

### Backend

- Node.js and Express
- MongoDB with Mongoose
- Zod environment validation
- Helmet, CORS, Cookie Parser, and Express Rate Limit
- dotenv
- Argon2id password hashing
- JWT authentication

### Development

- npm workspaces
- concurrently
- nodemon
- ESLint
- Prettier
- Node.js built-in test runner
- Vitest and React Testing Library

## Folder structure

```text
revoid-tournament-platform/
├── client/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── services/
│   └── .env.example
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── utils/
│   └── .env.example
├── docs/
├── .github/
└── package.json
```

## Prerequisites

- Node.js 20.19 or newer
- npm 10 or newer
- MongoDB running locally or a MongoDB connection URI

## Installation

```bash
npm install
```

The root workspace installs both client and server dependencies.

## Environment setup

Create local environment files from the examples:

```bash
copy client\.env.example client\.env
copy server\.env.example server\.env
```

Use PowerShell `Copy-Item` if `copy` is unavailable.

Do not commit `.env` files. The server validates required variables at startup.

The server requires `MONGO_URI` and `CLIENT_URL`. `TRUST_PROXY` is optional and
defaults to `false`. Use only the proxy trust setting required by the deployment
provider.

Authentication also requires `JWT_SECRET` and `CSRF_SECRET` with at least 32
characters. The `.env.example` file contains empty values; fill them locally with
random secrets. Never commit real secrets.

Cookie defaults are development-friendly:

- `AUTH_COOKIE_SECURE=false`
- `AUTH_COOKIE_SAME_SITE=lax`
- `CSRF_COOKIE_SECURE=false`
- `CSRF_COOKIE_SAME_SITE=lax`

Production must use secure cookies. If frontend and backend are on different
sites, use `SameSite=None` with `Secure=true` and document the domain relationship.

## Local development

```bash
npm run dev
```

This starts the frontend and backend together:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:4400`

Run one side only:

```bash
npm run dev:client
npm run dev:server
```

Production-style backend start:

```bash
npm --workspace server run start
```

Build and lint:

```bash
npm run build
npm run lint
```

Formatting and tests:

```bash
npm run format
npm run format:check
npm test
```

The test suite includes backend health/readiness/error tests, authentication,
authorization, profile, password and reset tests, plus frontend auth-state and
protected-route tests.

## Health and readiness

### Liveness

```text
GET /api/v1/health
```

Successful response:

```json
{
  "success": true,
  "message": "ReVoid API is running",
  "database": "connected"
}
```

The `database` value reflects the current Mongoose connection state.

### Readiness

```text
GET /api/v1/ready
```

The endpoint returns HTTP 200 only when MongoDB is connected. It returns HTTP 503
when MongoDB is disconnected, connecting or disconnecting.

The server connects to MongoDB before accepting HTTP traffic. A MongoDB startup
failure prevents the HTTP server from becoming ready.

## Production API configuration

Set `VITE_API_URL` in `client/.env` for production builds. Production builds fail
when it is missing. Local development retains the localhost fallback.

Set `VITE_CSRF_HEADER_NAME=x-csrf-token` when using the default CSRF header.

## TRUST_PROXY configuration

`TRUST_PROXY=false` is the safe default. Configure it only when the application is
behind a known reverse proxy:

- A positive hop count, such as `TRUST_PROXY=1`, for one trusted proxy.
- A comma-separated list of trusted proxy IP/CIDR values.
- Named subnet values supported by Express, such as `loopback`.

Do not configure `TRUST_PROXY=true`; it trusts every proxy and can enable IP
spoofing. Document the provider's proxy topology before enabling this setting.

## Mobile-first policy

ReVoid is developed mobile-first. Features must work from 320px upward and be
checked at 320px, 360px, 375px, 390px, 430px, 768px, 1024px, 1280px and 1440px.
Navigation, tables, charts, dialogs, forms and cards must remain usable in portrait
and landscape layouts.

## Authentication endpoints

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `GET /api/v1/auth/csrf`
- `PATCH /api/v1/auth/change-password`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `POST /api/v1/auth/email-verification/request`
- `POST /api/v1/auth/verify-email`
- `PATCH /api/v1/users/me`

Authentication uses HttpOnly JWT cookies. State-changing authenticated requests
require a signed CSRF token from the CSRF cookie and `X-CSRF-Token` header.

## Super Admin provisioning

Set `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_USERNAME`, `SUPER_ADMIN_PASSWORD` and
optional `SUPER_ADMIN_DISPLAY_NAME`, then run:

```bash
npm run provision:admin
```

The command refuses to overwrite or promote an existing account. It does not
print the password. No public Super Admin registration endpoint exists.

For interactive provisioning, run the command from a TTY and enter the password
through masked input. `SUPER_ADMIN_PASSWORD_FILE` supports a secret-manager or
file workflow. Environment-variable password fallback remains supported for
automation but can leak through shell history/process inspection.

## Email provider status

A Resend adapter is implemented for password reset and email verification.
Production startup requires EMAIL_PROVIDER=resend, a valid API key and a sender
domain verified with the provider. Local development may use
EMAIL_PROVIDER=disabled.

When `REQUIRE_EMAIL_VERIFICATION=true`, existing JWTs are checked in authentication
middleware. Unverified users are allowed only on session restoration, logout,
password change and verification-request endpoints required to complete
verification. Protected application endpoints remain blocked.

## Session invalidation

Logout requires authentication and increments `authSessionVersion`. This invalidates
all JWT sessions for that user, including copied JWTs. Password change and reset
also increment the version. Browser cookie clearing alone is not revocation.

## Production deployment and release validation

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the production environment,
Cloudinary image uploads, email delivery, cookie topology, health checks and
release checklist. GitHub Actions runs formatting, lint, tests and the production
frontend build on pushes and pull requests.

Production startup requires secure cookies, Resend credentials, Cloudinary
credentials and separate signed avatar/banner upload presets. The API cannot be deployed to production until those external
service credentials and domain settings are supplied.

## Development roadmap

- Milestone 1: project foundation
- Milestone 2: authentication and user accounts
- Milestone 3: player profiles and role authorization
- Milestone 4: tournament configuration and registration
- Milestone 5: match operations, results, and leaderboards
- Milestone 6: approved payment infrastructure

FFI and FFM compatibility must remain explicitly configurable. The platform must
never assume that players from both game versions can compete together.
