import { createHash, randomBytes } from 'node:crypto'

export function createRandomToken() {
  return randomBytes(32).toString('base64url')
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}
