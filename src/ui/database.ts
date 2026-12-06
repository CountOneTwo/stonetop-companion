// The one database connection the screens share (storage/database.ts).
import { openDatabase } from '../storage/database'

export const database = openDatabase()

/** Ask the browser to keep the data even when space runs low (TECHNICAL.md 5). Harmless if refused. */
export function askToKeepData(): void {
  navigator.storage?.persist?.().catch(() => {})
}
