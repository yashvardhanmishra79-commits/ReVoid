import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const clientRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, clientRoot, '')
  const apiUrl = environment.VITE_API_URL?.trim()

  if (mode === 'production' && !apiUrl) {
    throw new Error('VITE_API_URL is required for production builds. Configure it in client/.env.')
  }

  return {
    plugins: [react(), tailwindcss()],
  }
})
