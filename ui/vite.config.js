import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // In dev: any request to /api/* is forwarded to the FastAPI backend.
      // The sentinelApi.js BASE falls back to http://localhost:8000 in dev,
      // so this proxy isn't strictly required but helps if you use relative paths.
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
