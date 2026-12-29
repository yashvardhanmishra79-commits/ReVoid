import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { connectDatabase, disconnectDatabase } from '../src/config/database.js'
import User from '../src/models/User.js'
import { hashPassword } from '../src/services/passwordService.js'

const provisioningSchema = z.object({
  SUPER_ADMIN_EMAIL: z.string().trim().toLowerCase().email(),
  SUPER_ADMIN_USERNAME: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(20)
    .regex(/^[a-z0-9_]+$/),
  SUPER_ADMIN_PASSWORD: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z
      .string()
      .min(12)
      .max(128)
      .regex(/[a-z]/)
      .regex(/[A-Z]/)
      .regex(/\d/)
      .regex(/[^A-Za-z0-9\s]/)
      .optional(),
  ),
  SUPER_ADMIN_PASSWORD_FILE: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().trim().min(1).optional(),
  ),
  SUPER_ADMIN_DISPLAY_NAME: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().trim().min(1).max(50).optional(),
  ),
})

export async function readMaskedPassword(prompt = 'Super Admin password: ') {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    throw new Error('Masked password input requires an interactive terminal')
  }

  process.stdout.write(prompt)
  process.stdin.setRawMode(true)
  process.stdin.resume()
  process.stdin.setEncoding('utf8')

  return new Promise((resolve, reject) => {
    let password = ''

    function cleanup() {
      process.stdin.removeListener('data', onData)
      process.stdin.setRawMode(false)
      process.stdin.pause()
      process.stdout.write('\n')
    }

    function onData(chunk) {
      for (const character of chunk) {
        if (character === '\r' || character === '\n') {
          cleanup()
          resolve(password)
          return
        }

        if (character === '\u0003') {
          cleanup()
          reject(new Error('Password input cancelled'))
          return
        }

        if (character === '\u0008' || character === '\u007f') {
          password = password.slice(0, -1)
          continue
        }

        password += character
      }
    }

    process.stdin.on('data', onData)
  })
}

export async function provisionAdmin({
  environment = process.env,
  passwordReader = readMaskedPassword,
  connect = connectDatabase,
  disconnect = disconnectDatabase,
  userModel = User,
} = {}) {
  const result = provisioningSchema.safeParse(environment)

  if (!result.success) {
    console.error('Super Admin provisioning configuration is incomplete or invalid')
    return 1
  }

  const input = result.data
  let password = input.SUPER_ADMIN_PASSWORD

  if (!password && input.SUPER_ADMIN_PASSWORD_FILE) {
    password = (await readFile(input.SUPER_ADMIN_PASSWORD_FILE, 'utf8')).trim()
  }

  if (!password && (process.stdin.isTTY || passwordReader !== readMaskedPassword)) {
    password = await passwordReader()
  }

  if (!password) {
    console.error('Super Admin password is required')
    return 1
  }

  const passwordResult = provisioningSchema.shape.SUPER_ADMIN_PASSWORD.safeParse(password)

  if (!passwordResult.success) {
    console.error('Super Admin password does not meet the strength policy')
    return 1
  }

  try {
    await connect()

    const existingUser = await userModel.findOne({
      $or: [{ email: input.SUPER_ADMIN_EMAIL }, { username: input.SUPER_ADMIN_USERNAME }],
    })

    if (existingUser) {
      console.error('Refusing to overwrite or promote an existing account')
      return 1
    }

    const passwordHash = await hashPassword(password)
    await userModel.create({
      username: input.SUPER_ADMIN_USERNAME,
      email: input.SUPER_ADMIN_EMAIL,
      passwordHash,
      displayName: input.SUPER_ADMIN_DISPLAY_NAME ?? input.SUPER_ADMIN_USERNAME,
      role: 'SUPER_ADMIN',
      isEmailVerified: true,
    })

    console.log('Super Admin account provisioned successfully')
    return 0
  } catch (error) {
    console.error(
      `Super Admin provisioning failed: ${error instanceof Error ? error.name : 'Unknown error'}`,
    )
    return 1
  } finally {
    await disconnect()
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  void provisionAdmin().then((status) => {
    process.exitCode = status
  })
}
