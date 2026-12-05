// Setup for the automated tests (npm test). Tests live in tests/, one file per topic.
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // A stand-in for the browser's database, so storage can be tested without a browser.
    setupFiles: ['fake-indexeddb/auto'],
  },
})
