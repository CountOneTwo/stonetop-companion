// The stamps kept next to each record (Phase 11.1, core/syncState.ts). After a save, `refreshStamps`
// compares the record with its last stamped version and stamps what changed, in one transaction, so
// two tabs never stamp over each other. The first time, the stamps come from the change log.
import type { Campaign, Character, Note } from '../core/model'
import { initialState, needsStamp, stampRecord, stampedOf, stateAfterMerge, syncKey, type SyncRecordType, type SyncState } from '../core/syncState'
import type { Stamped } from '../core/merge'
import type { AppDatabase } from './database'

type RecordOf<K extends SyncRecordType> = K extends 'character' ? Character : K extends 'campaign' ? Campaign : Note

const tableOf = (database: AppDatabase, recordType: SyncRecordType) =>
  (recordType === 'character' ? database.characters : recordType === 'campaign' ? database.campaigns : database.notes) as unknown as import('dexie').Table<{ id: string; updatedAt?: string; createdAt?: string }, string>

/**
 * Stamps what changed in a record since it was last stamped (or makes its first stamps). Returns the
 * record with its stamps, or undefined when the record isn't there.
 */
export async function refreshStamps<K extends SyncRecordType>(database: AppDatabase, recordType: K, recordId: string): Promise<Stamped<RecordOf<K>> | undefined> {
  return database.transaction('rw', [tableOf(database, recordType), database.sync, database.changes], async () => {
    const record = await tableOf(database, recordType).get(recordId)
    if (!record) return undefined
    const key = syncKey(recordType, recordId)
    const state = await database.sync.get(key)
    let next: SyncState
    if (!state) {
      const changes = recordType === 'character' ? await database.changes.where('recordId').equals(recordId).toArray() : []
      next = initialState(recordType, record, changes, database.clock.device)
    } else {
      // The clock ticks only when something changed; otherwise only the snapshot follows (e.g. the open tab).
      next = stampRecord(state, record, needsStamp(state, record) ? database.clock.tick() : '', Date.now())
    }
    if (next !== state) await database.sync.put(next)
    return stampedOf(next, record as unknown as RecordOf<K>)
  })
}

/** Stamps every record of a campaign: the campaign, its characters, its notes. */
export async function refreshCampaignStamps(database: AppDatabase, campaignId: string): Promise<void> {
  await refreshStamps(database, 'campaign', campaignId)
  const characterIds = (await database.characters.where('campaignId').equals(campaignId).primaryKeys()) as string[]
  for (const id of characterIds) await refreshStamps(database, 'character', id)
  const noteIds = (await database.notes.where('campaignId').equals(campaignId).primaryKeys()) as string[]
  for (const id of noteIds) await refreshStamps(database, 'note', id)
}

/** Stamps every note of a campaign. */
export async function refreshNoteStamps(database: AppDatabase, campaignId: string): Promise<void> {
  const noteIds = (await database.notes.where('campaignId').equals(campaignId).primaryKeys()) as string[]
  for (const id of noteIds) await refreshStamps(database, 'note', id)
}

/** A record's sync state, without stamping (undefined when it has none yet). */
export async function loadSyncState(database: AppDatabase, recordType: SyncRecordType, recordId: string): Promise<SyncState | undefined> {
  return database.sync.get(syncKey(recordType, recordId))
}

/**
 * Writes a merged (or newly imported) record with its stamps. Call inside a transaction that includes
 * the record's table and `sync`. The clock remembers the stamps it saw.
 */
export async function putMerged<T extends { id: string }>(database: AppDatabase, recordType: SyncRecordType, merged: Stamped<T>): Promise<void> {
  const key = syncKey(recordType, merged.record.id)
  const state: SyncState = (await database.sync.get(key)) ?? { key, recordType, recordId: merged.record.id, snapshot: merged.record, stamps: {}, base: merged.base, seen: {} }
  await tableOf(database, recordType).put(merged.record as never)
  await database.sync.put(stateAfterMerge(state, merged))
  database.clock.observe(Object.values(merged.stamps))
}

/** Remembers that a record was sent somewhere ("gm", "players") up to a stamp (11.3). */
export async function markSent(database: AppDatabase, recordType: SyncRecordType, recordId: string, to: string, stamp: string): Promise<void> {
  await database.transaction('rw', database.sync, async () => {
    const state = await database.sync.get(syncKey(recordType, recordId))
    if (state) await database.sync.put({ ...state, sent: { ...state.sent, [to]: stamp } })
  })
}

/** Forgets the stamps of deleted records. */
export async function deleteSyncStates(database: AppDatabase, keys: string[]): Promise<void> {
  if (keys.length) await database.sync.bulkDelete(keys)
}
