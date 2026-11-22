import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Backend URL from .env.local (see .env.example). The backend has no CORS, so
  // the dev server forwards /api/ to it. The Host header is kept
  // (no changeOrigin) so Django's CSRF Origin check matches the page origin.
  const target = loadEnv(mode, process.cwd(), '').ARCA_API_URL
  const proxy = target ? { '/api/': { target, changeOrigin: false } } : undefined
  return {
    plugins: [react(), tailwindcss()],
    server: { proxy },
  }
})
