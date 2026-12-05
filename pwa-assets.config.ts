// Creates the app icons (PNG in several sizes, favicon) from public/icon.svg.
// Run with: npm run icons
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Phones cut the home-screen icon into their own shape, so those icons get a
// full brown background instead of white corners.
const iconBackground = '#7a5c3e'

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: iconBackground } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: iconBackground } },
  },
  images: ['public/icon.svg'],
})
