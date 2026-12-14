import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' keeps asset URLs working both at / (local dev/preview) and at
// https://<user>.github.io/<repo>/ (GitHub Pages project site) with no config change.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // preview hosts used by the sandbox are proxied; allow any *.e2b.app host
    allowedHosts: ['.e2b.app', 'localhost'],
  },
  preview: { host: '0.0.0.0', allowedHosts: ['.e2b.app', 'localhost'] },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1200 },
})
