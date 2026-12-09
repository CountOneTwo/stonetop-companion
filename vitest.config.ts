// Setup for the automated tests (npm test). Tests live in tests/, one file per topic.
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Compiles the screens' shared state (src/ui/*.svelte.ts, Svelte runes) so it can be tested too.
  plugins: [svelte()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // A stand-in for the browser's database, so storage can be tested without a browser.
    setupFiles: ['fake-indexeddb/auto'],
  },
})
