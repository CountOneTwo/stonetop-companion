// Build setup for the app (Vite). Plain-language overview: docs/TECHNICAL.md.
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// The app is published at https://countonetwo.github.io/stonetop-companion/,
// so every file path starts with /stonetop-companion/.
const basePath = '/stonetop-companion/'

// The app's version for "Report a problem" (ACCURACY.md 4): package version and commit.
const packageVersion = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version
const commit = (() => {
  try {
    return execSync('git rev-parse --short HEAD').toString().trim()
  } catch {
    return 'dev'
  }
})()

export default defineConfig({
  base: basePath,
  define: { __APP_VERSION__: JSON.stringify(`${packageVersion} (${commit})`) },
  plugins: [
    svelte(),
    // Makes the app installable ("add to home screen") and usable offline.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'icon.svg', 'apple-touch-icon-180x180.png'],
      workbox: {
        // The bundled fonts (trial, font-options branch) are stored for offline use too.
        globPatterns: ['**/*.{js,wasm,css,html,woff2}'],
        // The content preview page (tools/converter) is a separate page, not part of the offline app:
        // don't answer it with the app, and don't store it for offline use.
        navigateFallbackDenylist: [/content-preview\.html$/],
        globIgnores: ['**/content-preview.html', '**/content-preview-de.html'],
        // The book content ships inside the app (about 3 MB), so the app file is larger than
        // the usual 2 MB limit for offline storage.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
      manifest: {
        name: 'Stonetop Companion',
        short_name: 'Stonetop',
        description: 'Companion app for the Stonetop tabletop RPG',
        theme_color: '#7a5c3e',
        background_color: '#faf8f3',
        display: 'standalone',
        start_url: basePath,
        scope: basePath,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  // The book content makes the app file about 3.8 MB (1.1 MB compressed) since the Book II places
  // (step 8.6); that's expected: everything is one file, stored for offline use.
  build: { chunkSizeWarningLimit: 4500 },
})
