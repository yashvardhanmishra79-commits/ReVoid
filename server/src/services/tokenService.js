import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function issueAuthToken(user) {
  return jwt.sign(
    {
      tokenVersion: user.authSessionVersion,
    },
    env.JWT_SECRET,
    {
      subject: user._id.toString(),
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      expiresIn: env.JWT_EXPIRES_IN,
      algorithm: 'HS256',
    },
  )
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.JWT_SECRET, {
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    algorithms: ['HS256'],
  })
}
