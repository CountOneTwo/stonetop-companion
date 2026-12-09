// Your library on this device (step 5.4): the custom entries, loaded once when the app starts and kept
// in step with the database and the shared lookup (content/library.ts), so a custom arcanum can be
// held, searched and shown like a book one. `version` changes with every change, for screens that
// keep something worked out from all entries (the finder's index).
import type { Entry } from '../core/model'
import { customEntries } from '../content/library'
import { deleteLibraryEntry, listLibraryEntries, saveLibraryEntry } from '../storage/libraryStore'
import { database } from './database'
import { saving } from './saveStatus.svelte'
import { onOtherTabChange } from './otherTabs'

export const customLibrary = $state<{ entries: Entry[]; version: number }>({ entries: [], version: 0 })

function refresh(): void {
  customLibrary.entries = [...customEntries.values()]
  customLibrary.version++
}

/** Loads the library; the app waits for it before drawing (a failure leaves it empty). */
export async function loadCustomLibrary(): Promise<void> {
  try {
    for (const entry of await listLibraryEntries(database)) customEntries.set(entry.id, entry)
  } catch {
    // Without the database the app still shows the books.
  }
  refresh()
}

/** Reads the library again after it was written to directly (restoring a backup). */
export async function reloadCustomLibrary(): Promise<void> {
  customEntries.clear()
  await loadCustomLibrary()
}

/** Saves a new or changed custom entry. */
export async function saveCustom(entry: Entry): Promise<void> {
  const plain = $state.snapshot(entry) as Entry
  await saving('library', () => saveLibraryEntry(database, plain), ['library'])
  customEntries.set(plain.id, plain)
  refresh()
}

/** Deletes a custom entry (characters that use it keep their ticks; the entry just isn't shown). */
export async function deleteCustom(id: string): Promise<void> {
  await saving('library', () => deleteLibraryEntry(database, id), ['library'])
  customEntries.delete(id)
  refresh()
}

// Changed in another open copy of the app (review 2026-12-09, finding 4).
onOtherTabChange((kind) => {
  if (kind === 'library' || kind === 'everything') void reloadCustomLibrary()
})
