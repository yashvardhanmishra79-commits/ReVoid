import axios from 'axios'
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

export async function register(input) {
  const response = await api.post('/auth/register', input)
  return response.data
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

export async function uploadProfileImage(file, kind) {
  const signatureResponse = await api.post('/users/me/media-signature', { kind })
  const signature = signatureResponse.data
  const formData = new FormData()

  formData.append('file', file)
  formData.append('api_key', signature.apiKey)
  formData.append('timestamp', String(signature.timestamp))
  formData.append('signature', signature.signature)
  formData.append('folder', signature.folder)
  formData.append('public_id', signature.publicId)
  formData.append('overwrite', String(signature.overwrite))
  formData.append('transformation', signature.transformation)
  formData.append('upload_preset', signature.uploadPreset)

  const uploadResponse = await axios.post(signature.uploadUrl, formData, {
    timeout: 30_000,
  })
  const secureUrl = uploadResponse.data?.secure_url
  const expectedPublicId = signature.folder + '/' + signature.publicId

  let uploadedUrl

  try {
    uploadedUrl = new URL(secureUrl)
  } catch {
    throw new Error('Image provider returned an invalid image URL')
  }

  if (
    uploadedUrl.protocol !== 'https:' ||
    uploadedUrl.hostname !== 'res.cloudinary.com' ||
    !uploadedUrl.pathname.startsWith('/' + signature.cloudName + '/image/upload/') ||
    uploadResponse.data?.public_id !== expectedPublicId
  ) {
    throw new Error('Image provider returned an unexpected image URL')
  }

  const field = kind === 'avatar' ? 'avatar' : 'banner'
  const profileResponse = await api.patch('/users/me', { [field]: secureUrl })
  return profileResponse.data.user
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
