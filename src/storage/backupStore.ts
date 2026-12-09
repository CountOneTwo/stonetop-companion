// Reading everything for a backup and restoring one (core/backup.ts), each in one go.
import type { BackupContent } from '../core/backup'
import type { AppDatabase } from './database'

/** Everything a backup holds, read in one transaction so the file is consistent. */
export async function readEverything(database: AppDatabase): Promise<BackupContent> {
  return database.transaction('r', database.campaigns, database.characters, database.notes, database.library, async () => ({
    campaigns: await database.campaigns.toArray(),
    characters: await database.characters.toArray(),
    notes: await database.notes.toArray(),
    library: await database.library.toArray(),
  }))
}

/** The ids already on this device, per kind of record. */
export async function idsHere(database: AppDatabase): Promise<{ campaigns: Set<string>; characters: Set<string>; notes: Set<string>; library: Set<string> }> {
  const keys = async (table: { toCollection(): { primaryKeys(): Promise<string[]> } }) => new Set(await table.toCollection().primaryKeys())
  return {
    campaigns: await keys(database.campaigns),
    characters: await keys(database.characters),
    notes: await keys(database.notes),
    library: await keys(database.library),
  }
}

/** Writes restored records, all or nothing. */
export async function writeEverything(database: AppDatabase, content: BackupContent): Promise<void> {
  await database.transaction('rw', database.campaigns, database.characters, database.notes, database.library, async () => {
    await database.campaigns.bulkPut(content.campaigns)
    await database.characters.bulkPut(content.characters)
    await database.notes.bulkPut(content.notes)
    await database.library.bulkPut(content.library)
  })
}
