// Starts the app: loads the look (theme) and puts the main component on the page.
// First of all: coming back from Google's sign-in page (Drive test), before the address is read as a screen.
import './drive/redirectReturn'
import { mount } from 'svelte'
import './theme/theme.css'
import './theme/fonts.css'
import App from './App.svelte'
import { languageState } from './texts/language.svelte'
import { theme } from './ui/theme.svelte'
import { fontMode } from './ui/fontMode.svelte'
import { loadCustomLibrary } from './ui/customLibrary.svelte'
import { reportSaveProblem } from './ui/saveStatus.svelte'
import { registerSW } from 'virtual:pwa-register'
import { updateReady } from './ui/appUpdate.svelte'
import { pruneChangeLog } from './storage/characterStore'
import { database } from './ui/database'
import { driveSync } from './ui/driveSync.svelte'

// Something that went wrong in the background is shown, not just lost in the console (review 2026-12-09, finding 5).
window.addEventListener('unhandledrejection', (event) => reportSaveProblem('unexpected', event.reason))

// Offline use and updates: a new version waits until "Reload" on the bar at the bottom, or until the
// app is next opened (review 2026-12-09, finding 12). An app left open looks for one every hour.
const updateSW = registerSW({
  onNeedRefresh: () => updateReady(() => updateSW(true)),
  onRegisteredSW: (_url, registration) => {
    if (registration) setInterval(() => void registration.update().catch(() => {}), 60 * 60 * 1000)
  },
})

// The page's language, for screen readers and hyphenation.
document.documentElement.lang = languageState.code
// Light or dark, before anything is drawn.
theme.start()
// The font mode (Book, System or Readable), before anything is drawn.
fontMode.start()

// Your library's custom entries first, so every screen can find them (step 5.4).
loadCustomLibrary().then(() => mount(App, { target: document.getElementById('app')! }))

// Drive sync of linked campaigns (Phase 12): 2 s after a change, every 10 s while visible, on coming back.
driveSync.start()

// A while after starting, the change log is trimmed (review 2026-12-09, finding 10).
setTimeout(() => void pruneChangeLog(database).catch(() => {}), 10_000)
