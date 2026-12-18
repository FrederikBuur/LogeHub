import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Forward API calls to the local API, so the browser only talks to one origin (no CORS needed).
    proxy: {
      '/api': 'http://localhost:5080',
    },
  },
})
