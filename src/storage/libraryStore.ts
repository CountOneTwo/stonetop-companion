// Saving and loading the user's own library of custom entries (GEAR.md 3).
import type { Entry, EntryKind } from '../core/model'
import type { AppDatabase } from './database'

/** Saves a new or changed custom entry. Only custom entries belong here. */
export async function saveLibraryEntry(database: AppDatabase, entry: Entry): Promise<void> {
  if (entry.source.type !== 'custom') throw new Error(`Only custom entries go into the library, not ${entry.id}`)
  await database.library.put(entry)
}

/** All custom entries, or only those of one kind. */
export async function listLibraryEntries(database: AppDatabase, kind?: EntryKind): Promise<Entry[]> {
  return kind ? database.library.where('kind').equals(kind).toArray() : database.library.toArray()
}

/** Deletes a custom entry. */
export async function deleteLibraryEntry(database: AppDatabase, entryId: string): Promise<void> {
  await database.library.delete(entryId)
}
