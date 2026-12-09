// The stamps kept next to each record (Phase 11.1, core/syncState.ts). After a save, `refreshStamps`
// compares the record with its last stamped version and stamps what changed, in one transaction, so
// two tabs never stamp over each other. The first time, the stamps come from the change log.
import type { Campaign, Character, Note } from '../core/model'
import { deletedState, initialState, isDeletedState, needsStamp, stampRecord, stampedOf, stateAfterMerge, syncKey, type SyncRecordType, type SyncState } from '../core/syncState'
import { compareStamps, deletedRecord, merge, type Stamp, type Stamped } from '../core/merge'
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

/**
 * Keeps a tombstone in place of a deleted record's stamps (decided 2026-12-09: deleted stays deleted).
 * Call inside the transaction that deletes the record (it must include `sync`).
 */
export async function markDeleted(database: AppDatabase, recordType: SyncRecordType, recordIds: string[], stamp: string): Promise<void> {
  for (const recordId of recordIds) {
    const key = syncKey(recordType, recordId)
    const state = await database.sync.get(key)
    const record = await tableOf(database, recordType).get(recordId)
    await database.sync.put(deletedState(state, recordType, recordId, record, stamp))
  }
}

/**
 * The tombstones among some records ("character:<id>", …): deleted on this device and not there now.
 * By key.
 */
export async function deletedHere(database: AppDatabase, keys: string[]): Promise<Map<string, SyncState>> {
  const out = new Map<string, SyncState>()
  if (!keys.length) return out
  const states = await database.sync.bulkGet(keys)
  for (const state of states) {
    if (!isDeletedState(state)) continue
    if (await tableOf(database, state.recordType).get(state.recordId)) continue
    out.set(state.key, state)
  }
  return out
}

/**
 * A deletion from the Drive file (Phase 12): the record here is merged with the tombstone like any other
 * copy. If nothing here is newer than the deletion, the record is deleted here too (with its change log)
 * and keeps the tombstone; a newer change here keeps it (the change wins, and the next write puts it
 * back into the file). A record not here just keeps the tombstone. Campaigns are never deleted this way
 * (deleting a synced campaign only unlinks it on that device, PHASE12 decision 9).
 * Call inside a transaction over the record tables, `changes` and `sync`.
 */
export async function applyTombstone(database: AppDatabase, recordType: SyncRecordType, recordId: string, stamp: Stamp): Promise<'deleted' | 'kept' | 'noted' | 'none'> {
  if (recordType === 'campaign') return 'none'
  const key = syncKey(recordType, recordId)
  const local = await refreshStamps(database, recordType, recordId)
  const state = await database.sync.get(key)
  if (!local) {
    if (isDeletedState(state) && compareStamps(state.stamps[''], stamp) >= 0) return 'none'
    await database.sync.put(deletedState(state, recordType, recordId, undefined, stamp))
    return 'noted'
  }
  const result = merge(local as Stamped<{ id: string }>, deletedRecord<{ id: string }>(stamp, local.base))
  if (result.merged.record !== undefined) return 'kept'
  await database.changes.where('recordId').equals(recordId).delete()
  await tableOf(database, recordType).delete(recordId)
  await database.sync.put(deletedState(state, recordType, recordId, local.record, stamp))
  database.clock.observe([stamp])
  return 'deleted'
}

/** This device's tombstones (records deleted here), as the Drive file and the backup carry them. */
export async function localTombstones(database: AppDatabase): Promise<{ type: SyncRecordType; id: string; stamp: Stamp }[]> {
  return (await database.sync.toArray()).filter((state) => isDeletedState(state)).map((state) => ({ type: state.recordType, id: state.recordId, stamp: state.stamps[''] }))
}
