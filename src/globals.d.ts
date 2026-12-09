// Values the build fills in (vite.config.ts `define`).
/// <reference types="vite-plugin-pwa/client" />

/** The app version: package version and commit, e.g. "0.0.1 (abc1234)". */
declare const __APP_VERSION__: string

/** The book content's version (the last commit that changed src/content), written into files (Phase 11). */
declare const __CONTENT_VERSION__: string
