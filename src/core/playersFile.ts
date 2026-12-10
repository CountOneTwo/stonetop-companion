// The players' file in the GM's Drive (Phase 13, docs/PHASE13_PLAYERS_SYNC.md; the user's answer 1 A):
// `campaign.json`, shared with every invited player as "can edit". It is a sync file for the players
// (core/syncFile.ts, the same content as "Send to players": the campaign's name and steading without
// anything hidden, every character, custom entries cut by forPlayer; never boards, the fight, notes or
// anything else GM-only), plus:
//   - `deleted`: characters the GM deleted (tombstones), so they go on the players' devices too;
//   - `gmDevices`: the GM's device ids, so a player's app can tell the GM's changes to their own
//     character ("GM: HP 14 → 9") from their own other devices', whoever wrote the file last.
// Every device writes it whole (read, merge, write). Pure: no saving, no network.
import { notMerged, type Stamp } from './merge'
import { readSyncFile, SyncFileError, syncFileFormat, syncFileVersion, type SyncEntry, type SyncFile } from './syncFile'
import { stable, without, type DriveTombstone } from './driveCampaign'
import { syncKey } from './syncState'

export const playersFileName = 'campaign.json'
export const playersFileKind = 'campaign-players'

export type PlayersFile = SyncFile & { deleted: DriveTombstone[]; gmDevices: string[] }

const isTombstone = (value: unknown): value is DriveTombstone => {
  const t = value as Partial<DriveTombstone> | null
  return !!t && t.type === 'character' && typeof t.id === 'string' && typeof t.stamp === 'string'
}

/** Reads the players' file; throws SyncFileError when it isn't one (then nothing is merged or written). */
export function readPlayersFile(text: string): PlayersFile {
  const file = readSyncFile(text)
  if (file.for !== 'players') throw new SyncFileError('damaged')
  const raw = JSON.parse(text) as { deleted?: unknown; gmDevices?: unknown }
  return {
    ...file,
    deleted: Array.isArray(raw.deleted) ? raw.deleted.filter(isTombstone) : [],
    gmDevices: Array.isArray(raw.gmDevices) ? raw.gmDevices.filter((d): d is string => typeof d === 'string') : [],
  }
}

export function makePlayersFile(file: Omit<PlayersFile, 'format' | 'version'>): string {
  const full = { format: syncFileFormat, version: syncFileVersion, ...file }
  return `${JSON.stringify(full, null, 2)}\n`
}

/** The device ids of the GM, this one added. */
export const withGmDevice = (devices: string[], device: string): string[] => (devices.includes(device) ? devices : [...devices, device])

/** Whether a stamp was made on one of the GM's devices. */
export const byGm = (gmDevices: string[]) => (stamp: Stamp): boolean => gmDevices.includes(stamp.split('@')[1] ?? '')

/**
 * What the file holds, for telling whether a device has anything it lacks (then it writes). Leaves out
 * what differs between devices by design: who wrote it and when, the fields each device keeps its own
 * (`notMerged`: e.g. view only, the open tab), the stamps' bookkeeping, the custom entries, the GM's
 * device list, stamps old enough to be pruned soon, and placeholder stamps without a device (the
 * record's base time, as a device stamps a record it got without stamps: the merge reads both alike). Records sorted, so the order doesn't matter.
 */
export function playersFingerprint(file: Pick<PlayersFile, 'campaign' | 'records' | 'deleted'>, now = Date.now(), tombstoneDays = 56): string {
  const oldest = new Date(now - (tombstoneDays - 1) * 86_400_000).toISOString()
  const fresh = (stamps: Record<string, string>) => Object.fromEntries(Object.entries(stamps).filter(([, s]) => s.split('@')[0] >= oldest && !s.endsWith('@')))
  const records = [...file.records]
    .sort((a, b) => syncKey(a.type, a.record.id).localeCompare(syncKey(b.type, b.record.id)))
    .map((e) => ({ key: syncKey(e.type, e.record.id), record: without(e.record, notMerged[e.type] ?? []), stamps: fresh(e.stamps) }))
  return stable({
    name: file.campaign.name,
    records,
    deleted: [...file.deleted].sort((a, b) => a.id.localeCompare(b.id)),
  })
}

/** The file's characters by id. */
export const charactersOf = (file: Pick<PlayersFile, 'records'>): Map<string, SyncEntry> => new Map(file.records.filter((e) => e.type === 'character').map((e) => [e.record.id, e]))

/** The file's campaign part (name and steading), if any. */
export const campaignEntryOf = (file: Pick<PlayersFile, 'records'>): SyncEntry | undefined => file.records.find((e) => e.type === 'campaign')
