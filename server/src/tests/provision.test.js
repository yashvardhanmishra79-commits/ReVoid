import assert from 'node:assert/strict'
import { test } from 'node:test'

process.env.NODE_ENV = 'test'
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/revoid_provision_test'
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters'
process.env.CSRF_SECRET = 'test-csrf-secret-at-least-32-characters'

const { provisionAdmin } = await import('../../scripts/provision-super-admin.js')

const baseEnvironment = {
  SUPER_ADMIN_EMAIL: 'admin@example.com',
  SUPER_ADMIN_USERNAME: 'super_admin',
  SUPER_ADMIN_DISPLAY_NAME: 'Super Admin',
}

test('provisioning refuses incomplete password configuration', async () => {
  process.exitCode = 0
  await provisionAdmin({
    environment: baseEnvironment,
    passwordReader: async () => '',
    connect: async () => {},
    disconnect: async () => {},
    userModel: {
      findOne: async () => null,
      create: async () => {},
    },
  })

  assert.equal(process.exitCode, 1)
})

test('provisioning refuses existing accounts', async () => {
  process.exitCode = 0
  let createCalled = false
  await provisionAdmin({
    environment: {
      ...baseEnvironment,
      SUPER_ADMIN_PASSWORD: 'StrongPassword123!',
    },
    connect: async () => {},
    disconnect: async () => {},
    userModel: {
      findOne: async () => ({ _id: 'existing' }),
      create: async () => {
        createCalled = true
      },
    },
  })

  assert.equal(process.exitCode, 1)
  assert.equal(createCalled, false)
})

test('provisioning uses masked input and creates SUPER_ADMIN', async () => {
  process.exitCode = 0
  let createdUser
  await provisionAdmin({
    environment: baseEnvironment,
    passwordReader: async () => 'StrongPassword123!',
    connect: async () => {},
    disconnect: async () => {},
    userModel: {
      findOne: async () => null,
      create: async (input) => {
        createdUser = input
      },
    },
  })

  assert.equal(process.exitCode, 0)
  assert.equal(createdUser.role, 'SUPER_ADMIN')
  assert.equal(createdUser.isEmailVerified, true)
  assert.ok(createdUser.passwordHash)
})
