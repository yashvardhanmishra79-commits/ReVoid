# ReVoid Production Deployment

This guide covers the current application foundation. A successful deployment does
not mean tournament operations are complete; see the README roadmap before
announcing a public tournament launch.

## 1. Required services

- A managed MongoDB database with a dedicated application database user.
- A Node.js 22 runtime for the Express API.
- A static hosting service for the Vite frontend.
- A Resend account with a verified sender domain for password reset and email
  verification delivery.
- A Cloudinary account for signed player avatar and banner uploads.

Use separate development and production credentials. Do not use a MongoDB
administrator account for the application.

## 2. Backend environment

Set these variables in the API host's secret/environment settings:

| Variable                        | Production value                                                              |
| ------------------------------- | ----------------------------------------------------------------------------- |
| NODE_ENV                        | production                                                                    |
| PORT                            | supplied by the hosting platform                                              |
| MONGO_URI                       | managed MongoDB connection URI                                                |
| CLIENT_URL                      | exact HTTPS frontend origin, no path                                          |
| TRUST_PROXY                     | false unless the provider proxy topology is verified                          |
| JWT_SECRET                      | unique random secret, at least 32 characters                                  |
| CSRF_SECRET                     | different unique random secret, at least 32 characters                        |
| AUTH_COOKIE_SECURE              | true                                                                          |
| CSRF_COOKIE_SECURE              | true                                                                          |
| AUTH_COOKIE_SAME_SITE            | lax for same-site deployments; none only when cross-site cookies are required |
| CSRF_COOKIE_SAME_SITE            | match the auth-cookie SameSite strategy                                       |
| EMAIL_PROVIDER                  | resend                                                                        |
| EMAIL_API_KEY                   | Resend API key stored as a secret                                             |
| EMAIL_FROM                      | sender address on a domain verified with Resend                               |
| EMAIL_API_URL                   | https://api.resend.com/emails unless using an approved compatible endpoint    |
| PASSWORD_RESET_URL              | https://your-frontend-domain/reset-password                                   |
| EMAIL_VERIFICATION_URL          | https://your-frontend-domain/verify-email                                     |
| CLOUDINARY_CLOUD_NAME           | Cloudinary cloud name                                                         |
| CLOUDINARY_API_KEY              | Cloudinary API key                                                            |
| CLOUDINARY_API_SECRET           | Cloudinary API secret stored as a secret                                      |
| CLOUDINARY_AVATAR_UPLOAD_PRESET | Signed avatar preset with image-only formats and 5 MB limit                   |
| CLOUDINARY_BANNER_UPLOAD_PRESET | Signed banner preset with image-only formats and 5 MB limit                   |

Generate independent application secrets with a cryptographically secure secret
generator, for example openssl rand -base64 48. Never reuse the same value for
JWT_SECRET and CSRF_SECRET.

Production startup intentionally fails if secure cookies, a real email provider,
or Cloudinary credentials are missing. This prevents silently deploying an
instance with broken account recovery or profile image uploads.

## 3. Frontend environment

Set the following at frontend build time:

- VITE_API_URL=https://your-api-domain/api/v1
- VITE_CSRF_HEADER_NAME=x-csrf-token

Vite variables are public and are embedded in the browser bundle. Never put
secrets, database credentials, API private keys, or signing keys in VITE_*
variables.

## 4. Cookie and domain topology

Prefer frontend and API hostnames under the same registrable domain, for example
app.example.com and api.example.com. Keep host-only cookies unless the
deployment demonstrably requires a shared cookie domain.

If the frontend and API are cross-site, set both cookie SameSite values to
none and keep both Secure flags enabled. Confirm that the browser, hosting
provider, CORS configuration, and domain topology support credentialed cookies.
Do not add wildcard CORS origins.

Set TRUST_PROXY only after checking the hosting provider's documented proxy
topology. Do not guess a hop count and do not set it to true.

## 5. Cloudinary upload configuration

The API signs upload parameters for the authenticated player. The browser uploads
directly to Cloudinary; the Cloudinary API secret never leaves the server.

Create two signed Cloudinary upload presets and set CLOUDINARY_AVATAR_UPLOAD_PRESET and CLOUDINARY_BANNER_UPLOAD_PRESET. Configure both presets so they:

- accept only JPG, PNG and WebP images;
- enforce a 5 MB maximum file size;
- disallow arbitrary file types and raw uploads;
- keep uploads in the revoid/profiles folder;
- do not permit unsigned uploads.

The application requests signed uploads for a per-player avatar or banner public
ID. Each preset applies its approved transformation. Configure Cloudinary account
limits as an additional safeguard. The browser's file-size check is usability
validation, not a security boundary.

## 6. Email delivery

The Resend adapter sends password-reset and email-verification messages. Verify
the sender domain and test both message flows before enabling email verification
as a mandatory account gate.

EMAIL_PROVIDER=disabled is supported only for local development and tests.
Production startup rejects it.

## 7. Database and first administrator

- Create a dedicated database and least-privilege database user.
- Restrict network access to the API host where supported.
- Enable automated backups and verify a restore procedure.
- Set SUPER_ADMIN_EMAIL, SUPER_ADMIN_USERNAME, and a secure
  SUPER_ADMIN_PASSWORD through the host's secret manager or run the controlled
  provisioning command from a secure environment.
- Run npm run provision:admin once; do not expose provisioning as a public API.

## 8. Health checks and release validation

Configure the API host's health check to use:

- Liveness: /api/v1/health
- Readiness: /api/v1/ready

Before launch:

1. Confirm GitHub Actions CI is green.
2. Confirm the frontend production build succeeds.
3. Confirm API startup validates all production environment variables.
4. Confirm MongoDB readiness returns 200.
5. Test registration, login, logout, password reset, and email verification.
6. Test avatar and banner uploads using a normal player account.
7. Confirm a normal player cannot open /admin.
8. Confirm mobile layouts at 320px, 360px, 390px, 430px and desktop widths.
9. Check logs for secrets, tokens, passwords, or personal data; none should be logged.
10. Verify backups and rollback procedures.

## 9. Features not yet launch-complete

The current codebase still does not implement tournament creation, tournament
registration, match scheduling, result verification, scoring, persistent
leaderboards, moderation workflows, or payment processing. Do not advertise
these as operational until the backend, UI, authorization, tests, and operational
procedures exist.

Do not add real-money payments or payouts until applicable legal and regulatory
requirements have been reviewed and approved.
