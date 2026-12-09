// The one database connection the screens share (storage/database.ts).
import { openDatabase } from '../storage/database'
import { databaseChanged } from './appUpdate.svelte'

export const database = openDatabase()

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
