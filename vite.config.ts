/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { raceServer } from './server/vitePlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), raceServer()],
  test: {
    include: ['{src,server}/**/*.test.ts'],
  },
})
