/// <reference types="vitest/config" />
import { execSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { raceServer } from './server/vitePlugin.ts'

/** The commit being built, for the version at the bottom of the page. Netlify says which one it is. */
function currentCommit(): string {
  if (process.env.COMMIT_REF) return process.env.COMMIT_REF.slice(0, 7)
  try {
    // Changes that aren't committed yet show as "-dirty".
    return execSync('git describe --always --exclude=* --abbrev=7 --dirty', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return 'unknown'
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), raceServer()],
  define: {
    __COMMIT__: JSON.stringify(currentCommit()),
    __BUILT_AT__: JSON.stringify(new Date().toISOString()),
  },
  test: {
    include: ['{src,server}/**/*.test.ts'],
  },
})
