// A newer version of the app (code review 2026-12-09, finding 12). It used to take over silently: an app
// left open on a phone kept running the old version for days, and a newer one in another tab that
// changed the database closed this tab's connection without a word, so its saves failed. Now a bar at
// the bottom says so, with "Reload" (which saves what is still being typed first).
import { flushPendingSaves } from './pendingSaves'

export const appUpdate = $state<{ ready: boolean; database: boolean; dismissed: boolean }>({ ready: false, database: false, dismissed: false })

/** How the new version is started (from the service worker registration, main.ts). */
let activate: (() => Promise<void>) | undefined

/** A new version was downloaded and waits (`start`: switches to it and reloads). */
export function updateReady(start: () => Promise<void>): void {
  activate = start
  appUpdate.ready = true
  appUpdate.dismissed = false
}

/** A newer version, open in another tab, changed the database: this tab must reload to save again. */
export function databaseChanged(): void {
  appUpdate.database = true
  appUpdate.dismissed = false
}

/** "Reload": saves what is waiting, then starts the new version (or just reloads). */
export async function reloadForUpdate(): Promise<void> {
  flushPendingSaves()
  // Give the saves just started a moment to finish.
  await new Promise((resolve) => setTimeout(resolve, 300))
  if (activate) await activate()
  else location.reload()
}

export function dismissUpdate(): void {
  appUpdate.dismissed = true
}
