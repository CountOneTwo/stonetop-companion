// The Google Drive prototype's test file (SYNC_CONCEPT.md 5.10 phase 3): one small record that every
// device "visits" (its own counter goes up), kept in Drive and merged with the real merge engine
// (core/merge.ts) in the read, merge, write loop that Drive sync will use (SYNC_CONCEPT "Decided":
// direct writing). Nothing of the app's own data is in it. No saving or network here.
import { makeStamp, merge, mergeSeen, notIn, seenOf, stampChanges, stampParts, type Stamp, type Stamped } from './merge'

export const driveTestFormat = 'stonetop-companion/drive-test'
export const driveTestVersion = 1

/** One device's visits. */
export type DriveTestVisit = { label: string; count: number; at: string }
export type DriveTestRecord = { id: 'drive-test'; devices: Record<string, DriveTestVisit> }

export type DriveTestFile = { format: typeof driveTestFormat; version: number; writtenAt: string } & Stamped<DriveTestRecord>

/** A fresh test record, before anyone visited. */
export const emptyTest = (time: string): Stamped<DriveTestRecord> => ({ record: { id: 'drive-test', devices: {} }, stamps: {}, base: makeStamp(time, ''), seen: {} })

/** This device visits: its counter goes up, stamped as a change made now. */
export function visit(stamped: Stamped<DriveTestRecord>, device: string, label: string, stamp: Stamp): Stamped<DriveTestRecord> {
  const before = stamped.record.devices[device]
  const record: DriveTestRecord = { ...stamped.record, devices: { ...stamped.record.devices, [device]: { label, count: (before?.count ?? 0) + 1, at: stampParts(stamp).time } } }
  return { record, stamps: stampChanges(stamped.stamps, stamped.record, record, stamp), base: stamped.base, seen: mergeSeen(stamped.seen, seenOf({ s: stamp })) }
}

export function makeTestFile(stamped: Stamped<DriveTestRecord>, writtenAt: string): string {
  const file: DriveTestFile = { format: driveTestFormat, version: driveTestVersion, writtenAt, ...stamped }
  return `${JSON.stringify(file, null, 2)}\n`
}

/** Reads the test file; throws on anything else (then nothing is written over it). */
export function readTestFile(text: string): Stamped<DriveTestRecord> {
  const data = JSON.parse(text) as Partial<DriveTestFile>
  if (data?.format !== driveTestFormat || typeof data.version !== 'number' || data.version > driveTestVersion) throw new Error('not-a-test-file')
  const record = data.record as DriveTestRecord | undefined
  if (!record || record.id !== 'drive-test' || typeof record.devices !== 'object' || record.devices === null) throw new Error('damaged')
  if (typeof data.base !== 'string' || typeof data.stamps !== 'object' || typeof data.seen !== 'object') throw new Error('damaged')
  return { record, stamps: data.stamps as Record<string, Stamp>, base: data.base, seen: data.seen as Record<string, Stamp> }
}

/**
 * One round of the loop: the copy in Drive merged into this device's, then this device's visit.
 * `taken`: how many values came from Drive.
 */
export function syncRound(local: Stamped<DriveTestRecord>, remote: Stamped<DriveTestRecord> | undefined, device: string, label: string, stamp: Stamp): { next: Stamped<DriveTestRecord>; taken: number } {
  if (!remote) return { next: visit(local, device, label, stamp), taken: 0 }
  const { merged, taken } = merge(local, remote)
  return { next: visit(merged, device, label, stamp), taken: taken.length }
}

/** After writing: this device's changes that the copy read back lacks (a near-simultaneous write lost them). */
export const lostAfterWrite = (written: Stamped<DriveTestRecord>, readBack: Stamped<DriveTestRecord>, device: string): string[] => notIn(written.stamps, readBack.stamps, device)
