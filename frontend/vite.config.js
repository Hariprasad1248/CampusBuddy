import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const frontendPort = Number(env.VITE_FRONTEND_PORT)

  if (!Number.isInteger(frontendPort) || frontendPort < 1 || frontendPort > 65535) {
    throw new Error('Set a valid VITE_FRONTEND_PORT in frontend/.env.local.')
  }
  if (!env.VITE_API_BASE_URL) {
    throw new Error('Set VITE_API_BASE_URL in frontend/.env.local.')
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: frontendPort,
      strictPort: true,
    },
  }
})