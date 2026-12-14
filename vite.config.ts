import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * base: './' + HashRouter ⇒ سایت هم در ریشه و هم در
 * https://<user>.github.io/<repo>/ بدون تنظیم بازنویسی کار می‌کند.
 */
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5173 },
  preview: { host: '0.0.0.0' },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1200 },
})
