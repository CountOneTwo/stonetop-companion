// What this device keeps next to each record for merging (Phase 11.1): the record as last stamped
// (`snapshot`), the stamps, the base, which devices' changes it has seen, and what was sent to whom.
// After every save the record is compared with the snapshot and what changed gets a stamp (stampRecord).
// The first time, the stamps come from the change log (core/model/change.ts). No saving here.
import type { Change } from './model'
import { merge, changedPaths, notMerged, type MergeResult, makeStamp, pruneTombstones, seenOf, mergeSeen, stampChanges, valueAt, valuePath, childPath, orderPath, sameValue, deletedRecord, deletedStampOf, newerStamp, type Stamp, type Stamped } from './merge'

export type SyncRecordType = 'character' | 'campaign' | 'note'

export type SyncState = {
  /** "character:<id>", "campaign:<id>", "note:<id>". */
  key: string
  recordType: SyncRecordType
  recordId: string
  /** The record as it was when last stamped. */
  snapshot: unknown
  stamps: Record<string, Stamp>
  base: Stamp
  seen: Record<string, Stamp>
  /** Per receiver ("gm", "players"): the newest stamp that was in the last file sent there (11.3). */
  sent?: Record<string, Stamp>
}

export const syncKey = (recordType: SyncRecordType, recordId: string): string => `${recordType}:${recordId}`

/** The base stamp of a record from before stamping: the time it was last saved, no device. */
export const baseStampOf = (record: { updatedAt?: string; createdAt?: string }): Stamp => makeStamp(record.updatedAt ?? record.createdAt ?? '1970-01-01T00:00:00.000Z', '')

/** Sets a stamp on a path; stamps under it go (the part was set as a whole then). */
function setStamp(stamps: Record<string, Stamp>, path: string, stamp: Stamp): void {
  for (const key of Object.keys(stamps)) if (key.startsWith(`${path}/`)) delete stamps[key]
  stamps[path] = stamp
}

/**
 * Stamps from a character's change log: each change that is still what the character holds gives the
 * changed value its time (a value since replaced, e.g. by an import, is left to the base).
 */
export function stampsFromChanges(record: { inventory?: { id: string }[] } & Record<string, unknown>, changes: Change[], device: string): Record<string, Stamp> {
  const stamps: Record<string, Stamp> = {}
  const sorted = [...changes].sort((a, b) => a.at.localeCompare(b.at))
  for (const change of sorted) {
    const stamp = makeStamp(change.at, device)
    switch (change.action) {
      case 'set-value': {
        const path = valuePath(change.path)
        if (sameValue(valueAt(record, path), change.after)) setStamp(stamps, path, stamp)
        break
      }
      case 'rename':
        if (record.name === change.after) setStamp(stamps, '/name', stamp)
        break
      case 'set-creation-step':
        if (sameValue(record.creationStep, change.after)) setStamp(stamps, '/creationStep', stamp)
        break
      case 'add-insert':
      case 'remove-insert':
        if (sameValue(record.insertIds, change.after)) setStamp(stamps, '/insertIds', stamp)
        break
      case 'add-item':
      case 'remove-item': {
        const path = childPath('/inventory', change.path)
        const there = valueAt(record, path) !== undefined
        if (there === (change.action === 'add-item')) {
          setStamp(stamps, path, stamp)
          setStamp(stamps, orderPath('/inventory'), stamp)
        }
        break
      }
      case 'update-item': {
        const before = (change.before ?? {}) as Record<string, unknown>
        const after = (change.after ?? {}) as Record<string, unknown>
        const path = childPath('/inventory', change.path)
        for (const field of new Set([...Object.keys(before), ...Object.keys(after)])) {
          if (field === 'id' || sameValue(before[field], after[field])) continue
          const fieldPath = childPath(path, field)
          if (sameValue(valueAt(record, fieldPath), after[field])) setStamp(stamps, fieldPath, stamp)
        }
        break
      }
    }
  }
  return stamps
}

/** The first sync state of a record: stamps from its change log (characters), the rest on the base. */
export function initialState(recordType: SyncRecordType, record: { id: string; updatedAt?: string; createdAt?: string }, changes: Change[], device: string): SyncState {
  const stamps = recordType === 'character' ? stampsFromChanges(record as never, changes, device) : {}
  return { key: syncKey(recordType, record.id), recordType, recordId: record.id, snapshot: record, stamps, base: baseStampOf(record), seen: seenOf(stamps) }
}

/**
 * The state after a save: what differs from the snapshot gets `stamp`; tombstones older than the
 * keeping time go. Unchanged state when nothing changed.
 */
export function stampRecord(state: SyncState, record: unknown, stamp: Stamp, now: number): SyncState {
  const skip = notMerged[state.recordType] ?? []
  const stamps = stampChanges(state.stamps, state.snapshot, record, stamp, skip)
  if (stamps === state.stamps) return sameValue(state.snapshot, record) ? state : { ...state, snapshot: record }
  return { ...state, snapshot: record, stamps: pruneTombstones(stamps, record, now), seen: mergeSeen(state.seen, seenOf({ s: stamp })) }
}

// --- Deleted records (decided 2026-12-09, the user: deleted stays deleted) ---------------------------

/**
 * The state of a deleted record: no snapshot, a tombstone at the root (core/merge.ts deletedRecord),
 * kept in place of its stamps. An imported copy of the record doesn't bring it back; Drive sync merges
 * it like any other record. Kept as long as the device keeps its data (it is one small entry).
 */
export function deletedState(state: SyncState | undefined, recordType: SyncRecordType, recordId: string, record: { updatedAt?: string; createdAt?: string } | undefined, stamp: Stamp): SyncState {
  const tombstone = deletedRecord(stamp, state?.base ?? baseStampOf(record ?? {}), state?.seen ?? {})
  return { key: syncKey(recordType, recordId), recordType, recordId, snapshot: undefined, stamps: tombstone.stamps, base: tombstone.base, seen: tombstone.seen }
}

/** Whether a sync state is a deleted record's tombstone. */
export const isDeletedState = (state: SyncState | undefined): state is SyncState => !!state && deletedStampOf(state) !== undefined

/** When a deleted record was deleted (ISO time), from its tombstone. */
export const deletedAt = (state: SyncState): string => (state.stamps[''] ?? '').split('@')[0]

/**
 * A deleted record brought back anyway ("Bring it back anyway"): the incoming copy with a root stamp
 * made now (newer than the tombstone, so the comeback also wins on other devices that have the
 * tombstone; the values keep their own stamps and still merge one by one).
 */
export function restoredStamped<T>(state: SyncState, incoming: Stamped<T>, stamp: Stamp): Stamped<T> {
  return { record: incoming.record, stamps: { ...incoming.stamps, '': stamp }, base: newerStamp(state.base, incoming.base) as Stamp, seen: mergeSeen(mergeSeen(state.seen, incoming.seen), seenOf({ '': stamp })) }
}

/** Whether a record has changes since its snapshot that need a stamp. */
export const needsStamp = (state: SyncState, record: unknown): boolean => changedPaths(state.snapshot, record, notMerged[state.recordType] ?? []).length > 0

/** The record with its stamps, as the merge takes it. */
export const stampedOf = <T>(state: SyncState, record: T): Stamped<T> => ({ record, stamps: state.stamps, base: state.base, seen: state.seen })

/** The state after a merge was written: the merged record is the new snapshot. */
export const stateAfterMerge = <T>(state: SyncState, merged: Stamped<T>): SyncState => ({ ...state, snapshot: merged.record, stamps: merged.stamps, base: merged.base, seen: merged.seen })

/**
 * Merges an incoming copy of a record into the local one: the fields that aren't merged stay local;
 * the time it was last changed is the later of both when the file brought anything in.
 */
export function mergeRecord<T extends { updatedAt?: string }>(recordType: SyncRecordType, local: Stamped<T>, incoming: Stamped<T>): MergeResult<T> {
  const result = merge(local, incoming, notMerged[recordType] ?? [])
  if (!result.taken.length) return result
  const later = [local.record.updatedAt, incoming.record.updatedAt].filter((t): t is string => !!t).sort().at(-1)
  return later ? { ...result, merged: { ...result.merged, record: { ...result.merged.record, updatedAt: later } } } : result
}
