import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const clientRoot = fileURLToPath(new URL('.', import.meta.url))

function validateProductionApiUrl(environment) {
  const apiUrl = environment.VITE_API_URL?.trim()

  if (!apiUrl) {
    if (environment['\ufeffVITE_API_URL']?.trim()) {
      throw new Error(
        'VITE_API_URL could not be read because client/.env starts with a UTF-8 BOM. Re-save client/.env as UTF-8 without BOM.',
      )
    }

    throw new Error(
      'VITE_API_URL is required for production builds. Set it in your build environment or client/.env (for example: https://<your-api-domain>/api/v1).',
    )
  }

  if (apiUrl.startsWith('/') && !apiUrl.startsWith('//')) {
    return
  }

  let parsedUrl

  try {
    parsedUrl = new URL(apiUrl)
  } catch {
    throw new Error(
      'VITE_API_URL must be a valid absolute HTTPS URL (for example: https://<your-api-domain>/api/v1) or a same-origin path starting with "/".',
    )
  }

  if (parsedUrl.protocol !== 'https:') {
    throw new Error('VITE_API_URL must use https:// for absolute production API URLs.')
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new Error('VITE_API_URL must not contain embedded credentials.')
  }
}

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, clientRoot, '')

  if (mode === 'production') {
    validateProductionApiUrl(environment)
  }

  return {
    plugins: [react(), tailwindcss()],
  }
})
