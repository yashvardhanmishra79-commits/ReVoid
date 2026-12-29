import { ipKeyGenerator, rateLimit } from 'express-rate-limit'

function createLimiter(limit, message, options = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      success: false,
      message,
    },
    ...options,
  })
}

export const loginLimiter = createLimiter(10, 'Too many login attempts', {
  skipSuccessfulRequests: true,
  keyGenerator: (request) => request.body?.identifier?.toLowerCase() || ipKeyGenerator(request.ip),
})

export const registrationLimiter = createLimiter(20, 'Too many registration attempts', {
  keyGenerator: (request) =>
    request.body?.email?.toLowerCase() ||
    request.body?.username?.toLowerCase() ||
    ipKeyGenerator(request.ip),
})

export const passwordResetLimiter = createLimiter(5, 'Too many password reset attempts', {
  keyGenerator: (request) =>
    request.body?.token || request.body?.email?.toLowerCase() || ipKeyGenerator(request.ip),
})

export const verificationLimiter = createLimiter(5, 'Too many verification attempts', {
  keyGenerator: (request) => request.body?.token || ipKeyGenerator(request.ip),
})
