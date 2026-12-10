// The campaign file kept in Google Drive (Phase 12, docs/PHASE12_DRIVE_SYNC.md): the ordinary campaign
// file (core/exports.ts, the same as ⇩ Export campaign, with stamps) plus the records of the campaign
// that were deleted (tombstones, as in the backup), so a deletion on one device reaches the others.
// Because it *is* a campaign file, it also imports by hand (Import campaign ignores the extra part).
// Pure: no saving, no network.
import type { BackupTombstone } from './backup'
import { compareStamps, notMerged, tombstoneDays } from './merge'
import { readCampaignFile } from './exports'
import { syncKey } from './syncState'

export type DriveTombstone = BackupTombstone

/** What Drive knows the file by (its `appProperties`), so the app finds its campaign files again. */
export const driveCampaignKind = 'campaign-gm'
export const driveCampaignFileName = 'campaign-gm.json'
export const driveFolderName = (campaignName: string): string => `Stonetop – ${campaignName || '…'}`

const isTombstone = (value: unknown): value is DriveTombstone => {
  const t = value as Partial<DriveTombstone> | null
  return !!t && (t.type === 'campaign' || t.type === 'character' || t.type === 'note') && typeof t.id === 'string' && typeof t.stamp === 'string'
}

/** Reads the Drive file: the campaign file (throws its CampaignFileError) and its tombstones (unreadable ones are left out). */
export function readDriveCampaign(text: string): ReturnType<typeof readCampaignFile> & { deleted: DriveTombstone[] } {
  const content = readCampaignFile(text)
  const raw = (JSON.parse(text) as { deleted?: unknown }).deleted
  return { ...content, deleted: Array.isArray(raw) ? raw.filter(isTombstone) : [] }
}

/** The Drive file: a campaign file's text with the tombstones added. */
export function makeDriveCampaign(campaignFileText: string, deleted: DriveTombstone[]): string {
  const file = JSON.parse(campaignFileText) as Record<string, unknown>
  return `${JSON.stringify(deleted.length ? { ...file, deleted } : file, null, 2)}\n`
}

/**
 * The tombstones the file keeps after this device writes it: the file's own, and this device's for
 * records the file has or had (a record deleted here that never was in the file doesn't concern it),
 * the newer one per record; none for a record the written file holds (it came back, or the edit won).
 */
export function tombstonesToWrite(fileRecordKeys: Iterable<string>, fileDeleted: DriveTombstone[], localDeleted: DriveTombstone[], writtenKeys: Set<string>): DriveTombstone[] {
  const concerned = new Set([...fileRecordKeys, ...fileDeleted.map((t) => syncKey(t.type, t.id))])
  const out = new Map<string, DriveTombstone>()
  for (const t of [...fileDeleted, ...localDeleted]) {
    const key = syncKey(t.type, t.id)
    if (!concerned.has(key) || writtenKeys.has(key)) continue
    const before = out.get(key)
    if (!before || compareStamps(t.stamp, before.stamp) > 0) out.set(key, t)
  }
  return [...out.values()]
}

/** The keys ("character:<id>", …) of the records a read Drive file holds. */
export function recordKeysOf(content: { campaign: { id: string }; characters: { id: string }[]; notes: { id: string }[] }): string[] {
  return [syncKey('campaign', content.campaign.id), ...content.characters.map((c) => syncKey('character', c.id)), ...content.notes.map((n) => syncKey('note', n.id))]
}

/** JSON with object keys sorted, so two copies with the same content give the same text. */
export function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().filter((k) => (value as Record<string, unknown>)[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`).join(',')}}`
  return JSON.stringify(value) ?? 'null'
}

export const without = (record: object, fields: readonly string[]) => Object.fromEntries(Object.entries(record).filter(([k]) => !fields.includes(k)))

/**
 * What a Drive file holds, for telling whether this device has anything the file lacks (then it
 * writes) — without what differs between devices by design and would make two devices rewrite the
 * file back and forth: the fields each device keeps its own (`notMerged`), the stamps' bookkeeping
 * (`seen`, `base`), who wrote it and when, the custom library entries (each device keeps its own
 * version of a changed one), and stamps old enough to be pruned soon (item tombstones, `tombstoneDays`).
 */
export function fingerprintOf(content: Pick<ReturnType<typeof readDriveCampaign>, 'campaign' | 'characters' | 'notes' | 'sync' | 'deleted'>, now = Date.now()): string {
  const oldest = new Date(now - (tombstoneDays - 1) * 86_400_000).toISOString()
  const fresh = (stamps: Record<string, string> | undefined) => Object.fromEntries(Object.entries(stamps ?? {}).filter(([, s]) => s.split('@')[0] >= oldest))
  const records = content.sync?.records ?? {}
  return stable({
    campaign: without(content.campaign, notMerged.campaign),
    characters: [...content.characters].sort((a, b) => a.id.localeCompare(b.id)).map((c) => without(c, notMerged.character)),
    notes: [...content.notes].sort((a, b) => a.id.localeCompare(b.id)).map((n) => without(n, notMerged.note)),
    stamps: Object.fromEntries(Object.entries(records).map(([key, info]) => [key, fresh(info.stamps)])),
    deleted: [...content.deleted].sort((a, b) => `${a.type}:${a.id}`.localeCompare(`${b.type}:${b.id}`)),
  })
}
