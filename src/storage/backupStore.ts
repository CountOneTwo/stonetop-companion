// Reading everything for a backup and restoring one (core/backup.ts), each in one go.
import type { BackupContent, BackupTombstone } from '../core/backup'
import { deletedState, isDeletedState, syncKey } from '../core/syncState'
import type { AppDatabase } from './database'

/**
 * Everything a backup holds, read in one transaction so the file is consistent: with the tombstones of
 * deleted records (decided 2026-12-09), so they stay deleted where the backup is restored.
 */
export async function readEverything(database: AppDatabase): Promise<BackupContent> {
  return database.transaction('r', [database.campaigns, database.characters, database.notes, database.library, database.sync], async () => {
    const deleted: BackupTombstone[] = (await database.sync.toArray())
      .filter((state) => isDeletedState(state))
      .map((state) => ({ type: state.recordType, id: state.recordId, stamp: state.stamps[''] }))
    return {
      campaigns: await database.campaigns.toArray(),
      characters: await database.characters.toArray(),
      notes: await database.notes.toArray(),
      library: await database.library.toArray(),
      ...(deleted.length ? { deleted } : {}),
    }
  })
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

/**
 * Writes restored records, all or nothing. The backup's tombstones are kept only for records this
 * device has neither as a record nor with stamps of its own (it never overrides what is here).
 */
export async function writeEverything(database: AppDatabase, content: BackupContent): Promise<void> {
  await database.transaction('rw', [database.campaigns, database.characters, database.notes, database.library, database.sync], async () => {
    await database.campaigns.bulkPut(content.campaigns)
    await database.characters.bulkPut(content.characters)
    await database.notes.bulkPut(content.notes)
    await database.library.bulkPut(content.library)
    for (const tombstone of content.deleted ?? []) {
      const table = tombstone.type === 'campaign' ? database.campaigns : tombstone.type === 'character' ? database.characters : database.notes
      const key = syncKey(tombstone.type, tombstone.id)
      if ((await (table as unknown as { get(id: string): Promise<unknown> }).get(tombstone.id)) || (await database.sync.get(key))) continue
      await database.sync.put(deletedState(undefined, tombstone.type, tombstone.id, undefined, tombstone.stamp))
    }
  })
  database.clock.observe((content.deleted ?? []).map((t) => t.stamp))
}
