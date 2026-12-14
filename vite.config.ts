import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// مسیر دارایی‌ها نسبی است تا روی GitHub Pages (username.github.io/repo/) کار کند.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    // میزبان پیش‌نمایش sandbox (zsh-e2b) باید پذیرفته شود
    allowedHosts: ['.e2b.app'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // CSS واقعی پردازش می‌شود تا خطای سینتکس استایل‌ها هم در تست دیده شود
    css: true,
  },
});
