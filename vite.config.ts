// Build setup for the app (Vite). Plain-language overview: docs/TECHNICAL.md.
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, type Plugin } from 'vite'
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

// The book content's version for files (Phase 11.1, SYNC_CONCEPT.md 5.2): the last commit that changed src/content.
const contentVersion = (() => {
  try {
    return execSync('git log -1 --format=%h -- src/content').toString().trim() || 'dev'
  } catch {
    return 'dev'
  }
})()

// Files larger than this are not stored for offline use (the service worker skips them without a word).
const offlineLimit = 8 * 1024 * 1024
// The build stops when a file comes near it (code review 2026-12-09, finding 7), so the offline app
// never silently loses its main file. The app file is about 5.0 MB since the Book II content (9.x).
const sizeAlarm = 6.5 * 1024 * 1024

/** Stops the build when a file would be too large to be stored for offline use. */
function offlineSizeGuard(): Plugin {
  return {
    name: 'offline-size-guard',
    apply: 'build',
    generateBundle(_, bundle) {
      for (const file of Object.values(bundle)) {
        const size = file.type === 'chunk' ? Buffer.byteLength(file.code) : typeof file.source === 'string' ? Buffer.byteLength(file.source) : file.source.byteLength
        if (size > sizeAlarm)
          this.error(`${file.fileName} is ${(size / 1024 / 1024).toFixed(1)} MB: near the ${offlineLimit / 1024 / 1024} MB limit for offline use (vite.config.ts). Split the content into chunks, or raise both limits.`)
      }
    },
  }
}

export default defineConfig({
  base: basePath,
  define: { __APP_VERSION__: JSON.stringify(`${packageVersion} (${commit})`), __CONTENT_VERSION__: JSON.stringify(contentVersion) },
  plugins: [
    svelte(),
    offlineSizeGuard(),
    // Makes the app installable ("add to home screen") and usable offline.
    VitePWA({
      // A new version waits for "Reload" on the update bar (ui/appUpdate.svelte.ts) or the next start,
      // instead of taking over an open page silently (review 2026-12-09, finding 12). main.ts registers it.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.ico', 'icon.svg', 'apple-touch-icon-180x180.png'],
      workbox: {
        // The bundled fonts (theme/fonts.css) are stored for offline use too.
        globPatterns: ['**/*.{js,wasm,css,html,woff2}'],
        // The content preview page (tools/converter) is a separate page, not part of the offline app:
        // don't answer it with the app, and don't store it for offline use.
        navigateFallbackDenylist: [/content-preview\.html$/, /privacy\.html$/, /home\.html$/],
        globIgnores: ['**/content-preview.html', '**/content-preview-de.html'],
        // The book content ships inside the app (about 5 MB), so the app file is larger than
        // the usual 2 MB limit for offline storage. offlineSizeGuard stops the build well before it.
        maximumFileSizeToCacheInBytes: offlineLimit,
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
  // The book content makes the app file about 5.0 MB (about 1.5 MB compressed) since the Book II
  // content (phase 9); that's expected: everything is one file, stored for offline use. Vite's own
  // warning comes at 5.5 MB; offlineSizeGuard stops the build at 6.5 MB.
  build: { chunkSizeWarningLimit: 5500 },
})
