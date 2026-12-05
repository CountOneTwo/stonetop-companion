// New ids and timestamps for things the user creates (campaigns, characters, notes, changes).

/** A new random id, unique on every device (needed later for sync). */
export function newId(): string {
  return crypto.randomUUID()
}

/** The current time as ISO text, e.g. "2026-12-05T18:30:00.000Z". */
export function nowText(): string {
  return new Date().toISOString()
}

let lastChangeTime = 0

/**
 * A time for the change log that is always later than the previous one, even when two
 * changes happen in the same millisecond, so the log is always in the right order.
 */
export function nextChangeTimeText(): string {
  lastChangeTime = Math.max(Date.now(), lastChangeTime + 1)
  return new Date(lastChangeTime).toISOString()
}
