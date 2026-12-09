// The one database connection the screens share (storage/database.ts).
import { openDatabase } from '../storage/database'
import { databaseChanged } from './appUpdate.svelte'
import { HybridClock, type ClockState } from '../core/merge'
import { loadPref, savePref } from './devicePrefs'

export const database = openDatabase()

// This device's id and clock for stamping changes (Phase 11.1; device prefs, so the same in every tab).
const clockKey = 'sync-clock'
function deviceClock(): HybridClock {
  let state = loadPref<ClockState | undefined>(clockKey, undefined)
  if (!state?.device) {
    const random = (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)).replace(/-/g, '')
    state = { device: `d-${random.slice(0, 8)}`, last: 0 }
    savePref(clockKey, state)
  }
  return new HybridClock(state, Date.now, (s) => savePref(clockKey, s), () => loadPref<ClockState | undefined>(clockKey, undefined))
}
database.clock = deviceClock()

// A newer version of the app in another tab is changing the database's layout: let go of it, so it
// can, and say this tab must reload to save again (review 2026-12-09, finding 12).
database.on('versionchange', () => {
  database.close()
  databaseChanged()
  return false
})

/** Ask the browser to keep the data even when space runs low (TECHNICAL.md 5). Harmless if refused. */
export function askToKeepData(): void {
  navigator.storage?.persist?.().catch(() => {})
}
