import 'dotenv/config'
import { isIP } from 'node:net'
import { z } from 'zod'

const mongoUriSchema = z
  .string()
  .trim()
  .min(1, 'MONGO_URI is required')
  .refine(
    (value) => /^mongodb(?:\+srv)?:\/\/[^/\s]+(?:\/[^?\s]*)?(?:\?[^\s]*)?$/.test(value),
    'MONGO_URI must be a valid mongodb:// or mongodb+srv:// connection URI',
  )

const clientUrlSchema = z
  .string()
  .trim()
  .url('CLIENT_URL must be a valid URL')
  .superRefine((value, context) => {
    let url

    try {
      url = new URL(value)
    } catch {
      return
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      context.addIssue({
        code: 'custom',
        message: 'CLIENT_URL must use HTTP or HTTPS',
      })
    }

    if (url.username || url.password) {
      context.addIssue({
        code: 'custom',
        message: 'CLIENT_URL must not contain credentials',
      })
    }

    if (url.pathname !== '/' || url.search || url.hash) {
      context.addIssue({
        code: 'custom',
        message: 'CLIENT_URL must be an origin without a path, query, or fragment',
      })
    }
  })

const booleanSchema = z.enum(['true', 'false']).transform((value) => value === 'true')

const cookieSameSiteSchema = z.enum(['lax', 'strict', 'none'])

const cookieDomainSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z
    .string()
    .trim()
    .refine((value) => !value.startsWith('.'), 'Cookie domain must not start with a dot')
    .regex(
      /^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      'Cookie domain must be a valid hostname',
    )
    .optional(),
)

const secretSchema = z
  .string()
  .trim()
  .min(32, 'Secret must be at least 32 characters')
  .refine(
    (value) => !value.toLowerCase().includes('replace-with'),
    'Replace the example secret before starting the server',
  )
  .refine((value) => !/^(.)(?:\1){31,}$/.test(value), 'Secret must not be a repeated character')

const urlSchema = z.string().trim().url('Must be a valid URL')
const optionalUrlSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  urlSchema.optional(),
)
const optionalTextSchema = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().trim().min(1).optional(),
)

const namedTrustProxyValues = new Set(['loopback', 'linklocal', 'uniquelocal'])

function isValidCidr(value) {
  const [address, prefix] = value.split('/')

  if (!address || !prefix || !/^\d+$/.test(prefix)) {
    return false
  }

  const addressFamily = isIP(address)
  const maximumPrefix = addressFamily === 4 ? 32 : addressFamily === 6 ? 128 : 0

  return maximumPrefix > 0 && Number(prefix) <= maximumPrefix
}

function isValidTrustProxyEntry(value) {
  return namedTrustProxyValues.has(value) || isIP(value) !== 0 || isValidCidr(value)
}

const trustProxySchema = z
  .string()
  .trim()
  .optional()
  .superRefine((value, context) => {
    if (!value || value === 'false') {
      return
    }

    if (value === 'true') {
      context.addIssue({
        code: 'custom',
        message: 'TRUST_PROXY=true is not allowed; configure explicit trusted proxy hops',
      })
      return
    }

    if (/^\d+$/.test(value)) {
      const hopCount = Number(value)

      if (hopCount < 1 || hopCount > 10) {
        context.addIssue({
          code: 'custom',
          message: 'TRUST_PROXY hop count must be between 1 and 10',
        })
      }

      return
    }

    const entries = value.split(',').map((entry) => entry.trim())

    if (entries.length === 0 || entries.some((entry) => !entry || !isValidTrustProxyEntry(entry))) {
      context.addIssue({
        code: 'custom',
        message: 'TRUST_PROXY must be false, a hop count, or comma-separated IP/CIDR values',
      })
    }
  })
  .transform((value) => {
    if (!value || value === 'false') {
      return false
    }

    if (/^\d+$/.test(value)) {
      return Number(value)
    }

    return value.split(',').map((entry) => entry.trim())
  })

export const environmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4400),
    MONGO_URI: mongoUriSchema,
    CLIENT_URL: clientUrlSchema,
    TRUST_PROXY: trustProxySchema,
    JWT_SECRET: secretSchema,
    JWT_EXPIRES_IN: z
      .string()
      .trim()
      .regex(/^\d+(?:ms|s|m|h|d|w|y)?$/, 'JWT_EXPIRES_IN has an invalid duration')
      .default('7d'),
    JWT_ISSUER: z.string().trim().min(1).default('revoid-api'),
    JWT_AUDIENCE: z.string().trim().min(1).default('revoid-client'),
    AUTH_COOKIE_NAME: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]+$/, 'Cookie name contains unsupported characters')
      .default('revoid_auth'),
    AUTH_COOKIE_MAX_AGE_MS: z.coerce.number().int().positive().default(604_800_000),
    AUTH_COOKIE_SECURE: booleanSchema.default('false'),
    AUTH_COOKIE_SAME_SITE: cookieSameSiteSchema.default('lax'),
    AUTH_COOKIE_DOMAIN: cookieDomainSchema,
    ALLOW_COOKIE_DOMAIN: booleanSchema.default('false'),
    AUTH_COOKIE_PATH: z.string().trim().startsWith('/').default('/api/v1'),
    CSRF_SECRET: secretSchema,
    CSRF_COOKIE_NAME: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]+$/, 'Cookie name contains unsupported characters')
      .default('revoid_csrf'),
    CSRF_COOKIE_MAX_AGE_MS: z.coerce.number().int().positive().default(3_600_000),
    CSRF_TOKEN_TTL_MS: z.coerce.number().int().positive().default(3_600_000),
    CSRF_COOKIE_SECURE: booleanSchema.default('false'),
    CSRF_COOKIE_SAME_SITE: cookieSameSiteSchema.default('lax'),
    CSRF_COOKIE_DOMAIN: cookieDomainSchema,
    CSRF_COOKIE_PATH: z.string().trim().startsWith('/').default('/api/v1'),
    CSRF_HEADER_NAME: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]+$/, 'Header name contains unsupported characters')
      .default('x-csrf-token'),
    REQUIRE_EMAIL_VERIFICATION: booleanSchema.default('false'),
    EMAIL_PROVIDER: z.enum(['disabled', 'resend']).default('disabled'),
    EMAIL_FROM: z.string().trim().email().default('noreply@revoid.local'),
    EMAIL_API_KEY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().trim().optional(),
    ),
    EMAIL_API_URL: optionalUrlSchema,
    PASSWORD_RESET_URL: urlSchema.default('http://localhost:5173/reset-password'),
    EMAIL_VERIFICATION_URL: urlSchema.default('http://localhost:5173/verify-email'),
    EMAIL_REPLY_TO: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().trim().email().optional(),
    ),
    PASSWORD_RESET_TOKEN_TTL_MS: z.coerce.number().int().positive().default(3_600_000),
    EMAIL_VERIFICATION_TOKEN_TTL_MS: z.coerce.number().int().positive().default(86_400_000),
    CLOUDINARY_CLOUD_NAME: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .trim()
        .regex(/^[a-z0-9-]+$/i)
        .optional(),
    ),
    CLOUDINARY_API_KEY: optionalTextSchema,
    CLOUDINARY_API_SECRET: optionalTextSchema,
    CLOUDINARY_AVATAR_UPLOAD_PRESET: optionalTextSchema,
    CLOUDINARY_BANNER_UPLOAD_PRESET: optionalTextSchema,
  })
  .superRefine((value, context) => {
    if (value.EMAIL_PROVIDER === 'resend' && !value.EMAIL_API_KEY) {
      context.addIssue({
        code: 'custom',
        path: ['EMAIL_API_KEY'],
        message: 'EMAIL_API_KEY is required when EMAIL_PROVIDER=resend',
      })
    }

    if ((value.AUTH_COOKIE_DOMAIN || value.CSRF_COOKIE_DOMAIN) && !value.ALLOW_COOKIE_DOMAIN) {
      context.addIssue({
        code: 'custom',
        path: ['ALLOW_COOKIE_DOMAIN'],
        message: 'Cookie domains require ALLOW_COOKIE_DOMAIN=true and deployment documentation',
      })
    }

    if (
      value.AUTH_COOKIE_DOMAIN &&
      value.CSRF_COOKIE_DOMAIN &&
      value.AUTH_COOKIE_DOMAIN !== value.CSRF_COOKIE_DOMAIN
    ) {
      context.addIssue({
        code: 'custom',
        path: ['CSRF_COOKIE_DOMAIN'],
        message: 'Authentication and CSRF cookie domains must match',
      })
    }

    if (value.AUTH_COOKIE_PATH !== value.CSRF_COOKIE_PATH) {
      context.addIssue({
        code: 'custom',
        path: ['CSRF_COOKIE_PATH'],
        message: 'Authentication and CSRF cookies must use the same path',
      })
    }

    if (value.AUTH_COOKIE_SAME_SITE !== value.CSRF_COOKIE_SAME_SITE) {
      context.addIssue({
        code: 'custom',
        path: ['CSRF_COOKIE_SAME_SITE'],
        message: 'Authentication and CSRF cookies must use the same SameSite policy',
      })
    }

    if (value.AUTH_COOKIE_SECURE !== value.CSRF_COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        path: ['CSRF_COOKIE_SECURE'],
        message: 'Authentication and CSRF cookies must use the same Secure policy',
      })
    }
    if (value.NODE_ENV === 'production' && !value.AUTH_COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_COOKIE_SECURE'],
        message: 'AUTH_COOKIE_SECURE must be true in production',
      })
    }

    if (value.NODE_ENV === 'production' && !value.CSRF_COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        path: ['CSRF_COOKIE_SECURE'],
        message: 'CSRF_COOKIE_SECURE must be true in production',
      })
    }

    if (value.AUTH_COOKIE_SAME_SITE === 'none' && !value.AUTH_COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_COOKIE_SAME_SITE'],
        message: 'SameSite=None requires secure authentication cookies',
      })
    }

    if (value.NODE_ENV === 'production') {
      for (const [field, url] of [
        ['CLIENT_URL', value.CLIENT_URL],
        ['PASSWORD_RESET_URL', value.PASSWORD_RESET_URL],
        ['EMAIL_VERIFICATION_URL', value.EMAIL_VERIFICATION_URL],
      ]) {
        if (new URL(url).protocol !== 'https:') {
          context.addIssue({
            code: 'custom',
            path: [field],
            message: field + ' must use HTTPS in production',
          })
        }
      }
      if (value.EMAIL_PROVIDER !== 'resend' || !value.EMAIL_API_KEY) {
        context.addIssue({
          code: 'custom',
          path: ['EMAIL_PROVIDER'],
          message: 'Configure a working Resend email provider in production',
        })
      }
      if (!value.REQUIRE_EMAIL_VERIFICATION) {
        context.addIssue({
          code: 'custom',
          path: ['REQUIRE_EMAIL_VERIFICATION'],
          message: 'Email verification must be enabled in production',
        })
      }
      if (value.EMAIL_API_URL && new URL(value.EMAIL_API_URL).protocol !== 'https:') {
        context.addIssue({
          code: 'custom',
          path: ['EMAIL_API_URL'],
          message: 'EMAIL_API_URL must use HTTPS in production',
        })
      }
      if (value.EMAIL_FROM.endsWith('.local')) {
        context.addIssue({
          code: 'custom',
          path: ['EMAIL_FROM'],
          message: 'EMAIL_FROM must use a verified sender domain',
        })
      }
    }

    const cloudinaryValues = [
      value.CLOUDINARY_CLOUD_NAME,
      value.CLOUDINARY_API_KEY,
      value.CLOUDINARY_API_SECRET,
      value.CLOUDINARY_AVATAR_UPLOAD_PRESET,
      value.CLOUDINARY_BANNER_UPLOAD_PRESET,
    ]
    const configuredCloudinaryValues = cloudinaryValues.filter(Boolean).length
    if (configuredCloudinaryValues > 0 && configuredCloudinaryValues !== cloudinaryValues.length) {
      context.addIssue({
        code: 'custom',
        path: ['CLOUDINARY_CLOUD_NAME'],
        message: 'Configure all five Cloudinary variables together',
      })
    }
    if (value.NODE_ENV === 'production' && configuredCloudinaryValues !== cloudinaryValues.length) {
      context.addIssue({
        code: 'custom',
        path: ['CLOUDINARY_CLOUD_NAME'],
        message: 'Cloudinary credentials and signed upload presets are required in production',
      })
    }

    if (value.CSRF_COOKIE_SAME_SITE === 'none' && !value.CSRF_COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        path: ['CSRF_COOKIE_SAME_SITE'],
        message: 'SameSite=None requires secure CSRF cookies',
      })
    }
  })

const parsedEnvironment = environmentSchema.safeParse(process.env)

if (!parsedEnvironment.success) {
  console.error('Environment validation failed:')
  for (const issue of parsedEnvironment.error.issues) {
    console.error(`- ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}

export const env = parsedEnvironment.data
