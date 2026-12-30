# ReVoid

ReVoid is a production-oriented esports tournament platform for Free Fire India (FFI),
Free Fire MAX (FFM), and configurable tournament formats.

## Milestone 3 status

This repository contains the project foundation and authentication/user-account foundation:

- React + Vite frontend with Tailwind CSS and initial routes
- Express + Mongoose backend with environment validation, liveness and readiness
- Shared root development scripts
- ESLint, accessibility linting, Prettier and Node test configuration
- Architecture and security documentation
- Secure HttpOnly JWT cookie authentication
- Customizable player profiles with avatar/banner uploads and accent themes
- Password change and reset architecture
- Email verification architecture
- CSRF protection
- Controlled Super Admin provisioning
- Complete unified player profile read/update
- Server-side role authorization
- Role-aware frontend navigation
- Protected dashboard and Super Admin routes
- Backend Super Admin session verification endpoint

Tournament discovery, registration, match management, results, leaderboards and Super Admin operations are implemented. Real-money payments and payouts remain disabled.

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

See docs/DEPLOYMENT.md for the production environment and hosting checklist.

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
- `GET /api/v1/admin/me`

Authentication uses HttpOnly JWT cookies. State-changing authenticated requests
require a signed CSRF token from the CSRF cookie and `X-CSRF-Token` header.

`GET /api/v1/admin/me` requires the database-backed `SUPER_ADMIN` role. Frontend
route guards are UX controls; backend role middleware remains authoritative.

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

## Profile image uploads

Production requires Cloudinary credentials and two signed upload presets. Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_AVATAR_UPLOAD_PRESET` and `CLOUDINARY_BANNER_UPLOAD_PRESET`. Create both presets as signed presets in Cloudinary, restrict them to image uploads and JPG/PNG/WebP formats, set avatar/banner size limits to 3 MB/5 MB, and constrain the folder to `players/`. The API issues short-lived, user-specific signatures; the API secret never reaches the browser.

## Email provider status

`EMAIL_PROVIDER=disabled` is the default. Password reset and email verification
token architecture exists, but email delivery is not operational until a real
provider is configured and tested.

Transactional email supports the Resend HTTP provider. Set:

- `EMAIL_PROVIDER=resend`
- `EMAIL_API_KEY=<Resend API key>`
- `EMAIL_FROM=<verified sender>`
- `EMAIL_REPLY_TO=<optional reply-to>`
- `EMAIL_API_URL=https://api.resend.com/emails`

The default `EMAIL_PROVIDER=disabled` performs no delivery. When Resend is
configured, verification and reset emails are delivered with an idempotency key.
Delivery failures are logged without tokens or personal data and return a safe
false result to the authentication flow.

When `REQUIRE_EMAIL_VERIFICATION=true`, existing JWTs are checked in authentication
middleware. Unverified users are allowed only on session restoration, logout,
password change and verification-request endpoints required to complete
verification. Protected application endpoints remain blocked.

## Session invalidation

Logout requires authentication and increments `authSessionVersion`. This invalidates
all JWT sessions for that user, including copied JWTs. Password change and reset
also increment the version. Browser cookie clearing alone is not revocation.

## Tournament platform status

The frontend and backend now support:

- Public tournament discovery, filtering and detail pages
- Tournament registration and cancellation
- Solo, duo, squad and Clash Squad team-member validation
- Match schedules and recorded results
- Tournament and global leaderboards
- Public player profiles and statistics
- Player dashboard and my-tournaments
- Super Admin tournament CRUD
- Match creation and result entry
- Participant status management
- User role/status management
- Audit log viewing

FFI/FFM compatibility remains configurable per tournament. One account has one
unified player profile. Payment collection and payouts remain intentionally
unsupported until legal/regulatory approval.

## Development roadmap

- Milestone 1: project foundation
- Milestone 2: authentication and user accounts
- Milestone 3: player profiles and role authorization
- Milestone 4: tournament configuration and registration
- Milestone 5: match operations, results, and leaderboards
- Milestone 6: approved payment infrastructure

FFI and FFM compatibility must remain explicitly configurable. The platform must
never assume that players from both game versions can compete together.
