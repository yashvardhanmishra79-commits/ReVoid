import { api, setCsrfToken } from './api.js'

function updateCsrfToken(response) {
  if (response.data.csrfToken) {
    setCsrfToken(response.data.csrfToken)
  }

  return response.data
}

export async function ensureCsrfToken() {
  const response = await api.get('/auth/csrf')
  const data = updateCsrfToken(response)
  return data.csrfToken
}

export async function getCurrentUser() {
  const response = await api.get('/auth/me')
  return response.data.user
}

export async function getAdminSession() {
  const response = await api.get('/admin/me')
  return response.data
}

export async function register(input) {
  const response = await api.post('/auth/register', input)
  const data = updateCsrfToken(response)
  return data
}

export async function login(input) {
  const response = await api.post('/auth/login', input)
  const data = updateCsrfToken(response)
  return data
}

export async function logout() {
  await api.post('/auth/logout')
}

export async function updateProfile(input) {
  const response = await api.patch('/users/me', input)
  return response.data.user
}

export async function changePassword(input) {
  const response = await api.patch('/auth/change-password', input)
  const data = updateCsrfToken(response)
  return data
}

export async function forgotPassword(email) {
  const response = await api.post('/auth/forgot-password', { email })
  return response.data
}

export async function resetPassword(input) {
  const response = await api.post('/auth/reset-password', input)
  const data = updateCsrfToken(response)
  return data
}

export async function requestEmailVerification() {
  const response = await api.post('/auth/email-verification/request')
  return response.data
}

export async function verifyEmail(token) {
  const response = await api.post('/auth/verify-email', { token })
  return response.data
}
