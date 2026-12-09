// Several copies of the app open on one device (code review 2026-12-09, finding 4): two browser tabs,
// or the installed app and a tab. Each keeps what is open in memory and saves it whole, so without
// telling each other the last one to save silently undid the other's changes. Now every save says what
// it changed; the other copies read it again (unless they have changes of their own still saving).
// Nothing is sent anywhere else: BroadcastChannel only reaches this browser's own tabs.

/** What changed: a character, a campaign (fight, boards, steading), a campaign's notes, the library, or everything (an import). */
export type ChangedKind = 'character' | 'campaign' | 'notes' | 'library' | 'everything'
type Message = { kind: ChangedKind; id: string; from: string }

import { hasPendingSaves } from './pendingSaves'

const me = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Math.random())
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('stonetop-companion') : undefined
const listeners = new Set<(kind: ChangedKind, id: string) => void>()

channel?.addEventListener('message', (event: MessageEvent<Message>) => {
  const { kind, id, from } = event.data ?? {}
  if (!kind || from === me) return
  for (const listener of [...listeners]) listener(kind, id)
})

const localListeners = new Set<(kind: ChangedKind, id: string) => void>()

/** Tells the other open copies that something was saved (and this copy's Drive sync, Phase 12). */
export function announceChange(kind: ChangedKind, id = ''): void {
  channel?.postMessage({ kind, id, from: me } satisfies Message)
  for (const listener of [...localListeners]) listener(kind, id)
}

/** Listens for saves made in this copy (Drive sync sends them a few seconds later); call what it returns to stop. */
export function onLocalChange(listener: (kind: ChangedKind, id: string) => void): () => void {
  localListeners.add(listener)
  return () => localListeners.delete(listener)
}

/**
 * Drive sync merged changes into the database (Phase 12): the open screens of this copy read them again,
 * exactly as after another tab's save (and the other tabs are told too).
 */
export function reloadEverywhere(kind: ChangedKind, id = ''): void {
  channel?.postMessage({ kind, id, from: me } satisfies Message)
  for (const listener of [...listeners]) listener(kind, id)
}

/** Listens for changes saved by another open copy; call what it returns to stop. */
export function onOtherTabChange(listener: (kind: ChangedKind, id: string) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** For tests: as if another copy had saved this. */
export function receiveForTest(kind: ChangedKind, id = ''): void {
  for (const listener of [...listeners]) listener(kind, id)
}

/**
 * Runs `reload` once nothing here is still waiting to be saved (`busy`: this store's own saves under
 * way; typing not saved yet counts too) — what is here then is no newer than the database.
 */
export function reloadWhenIdle(busy: () => boolean, reload: () => void, tries = 40): void {
  if (!busy() && !hasPendingSaves()) reload()
  else if (tries > 0) setTimeout(() => reloadWhenIdle(busy, reload, tries - 1), 500)
}
