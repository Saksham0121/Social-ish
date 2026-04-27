import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The demo build reuses the backend's matching code from ../backend.
  server: { fs: { allow: ['..'] } },
})
