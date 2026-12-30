# Production deployment

This checklist describes a split frontend/API deployment (for example, a static frontend plus an API web service) backed by MongoDB Atlas. Do not deploy with development secrets or the example sender address.

## 1. Provision dependencies

- Create a MongoDB Atlas database and a least-privilege application database user.
- Use a replica-set deployment (or `mongos`); standalone production MongoDB is
  rejected at startup because registration integrity relies on transactions.
- Create a Resend account, add a sending domain, and verify the sender address.
- Create a Cloudinary account and two signed upload presets.
- Use HTTPS custom domains for the frontend and API where possible.

Configure both Cloudinary presets for signed image uploads only, JPG/PNG/WebP formats, a 3 MB avatar limit and a 5 MB banner limit. Do not enable unsigned uploads or add a conflicting folder prefix: the signed public_id already namespaces each asset under players/. The application issues user-specific signatures, but preset restrictions must also be configured in the Cloudinary dashboard.

## 2. Deploy the API service

Use the repository root as the service root.

- Install command: npm ci
- Start command: npm --workspace server run start
- Health check path: /api/v1/ready
- Runtime: Node.js 22 or newer

Set these server environment variables in the hosting dashboard:

- NODE_ENV=production
- PORT to the platform-provided port (if required by the host)
- MONGO_URI to the Atlas connection string
- CLIENT_URL to the exact HTTPS frontend origin
- JWT_SECRET and CSRF_SECRET to independent, cryptographically random values of at least 32 characters
- AUTH_COOKIE_SECURE=true
- CSRF_COOKIE_SECURE=true
- AUTH_COOKIE_SAME_SITE=none
- CSRF_COOKIE_SAME_SITE=none
- REQUIRE_EMAIL_VERIFICATION=true
- EMAIL_PROVIDER=resend
- EMAIL_API_KEY to the Resend API key
- EMAIL_FROM to the verified sender address
- EMAIL_API_URL=https://api.resend.com/emails
- PASSWORD_RESET_URL to the frontend reset-password URL
- EMAIL_VERIFICATION_URL to the frontend verification URL
- CLOUDINARY_CLOUD_NAME
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET
- CLOUDINARY_AVATAR_UPLOAD_PRESET
- CLOUDINARY_BANNER_UPLOAD_PRESET

If the frontend and API are on separate sites, SameSite=None is required for cross-site cookies and both cookies must remain Secure. Browser third-party cookie restrictions may still affect users; custom domains under the same registrable domain are preferred. Set TRUST_PROXY only after verifying the hosting provider's actual proxy topology. Never guess a proxy hop count or set TRUST_PROXY=true.

## 3. Deploy the frontend

Use the repository root as the build context.

- Build command: npm ci && npm run build
- Publish directory: client/dist
- Set VITE_API_URL to the API origin plus /api/v1.
- Set VITE_CSRF_HEADER_NAME=x-csrf-token unless the server uses a different header.

Rebuild the static site after changing frontend environment variables; Vite embeds VITE_* values at build time.

## 4. Provision the first Super Admin

Set SUPER_ADMIN_EMAIL, SUPER_ADMIN_USERNAME, and SUPER_ADMIN_PASSWORD as temporary secrets for the one-time provisioning command. Run npm run provision:admin. Remove the temporary password secret after provisioning. Do not create a public admin-registration route or store the password in the repository.

## 5. Verify before opening registration

1. Confirm /api/v1/health and /api/v1/ready return healthy responses.
2. Confirm registration, login, logout, email verification, and password reset.
3. Confirm cookies are HttpOnly, Secure, and have the intended SameSite policy.
4. Confirm a normal user cannot access Super Admin routes or private registration data.
5. Confirm avatar and banner uploads work with the configured signed presets.
6. Confirm team members, waitlisted users, and non-participants receive only the match data they are allowed to see.
7. Create a free test tournament, register players, enter a result, and verify standings.
8. Test responsive layouts at 320px, 375px, 768px, 1024px, and desktop widths.
9. Verify backups and restore procedures for MongoDB before accepting real users.

Real-money entry fees, payment collection, and payouts are disabled. Do not enable them until a compliant payment provider and applicable legal requirements have been reviewed.
