import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { validateProductionApiUrl } from './src/utils/productionApiUrl.js'

const clientRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, clientRoot, '')

  if (mode === 'production') {
    validateProductionApiUrl(environment)
  }

  return {
    plugins: [react(), tailwindcss()],
  }
})
