// Stamps in files, and the sync file (Phase 11.1–11.3, docs/SYNC_CONCEPT.md 5.2).
//
// - Character, campaign and steading files carry an optional `sync` part: the stamps of each record
//   in them, who wrote the file (device, GM or player) and the app and content versions. The files
//   keep their version 1: an older app ignores the part and reads them as before.
// - The sync file ("stonetop-companion/sync", version 1) is the envelope of 5.2 around one or more
//   records: what "Send to GM" and "Send to players" share (11.3), and later what Drive holds.
//   An older app refuses a newer version instead of damaging anything.
// Before merging, renamed content ids (src/content/renamedIds.json) are carried over, in the record
// and in its stamps. No saving here.
import { contentRenames, migrateCharacter, type Renames } from './idMigration'
import { childPath, pathSegments, valuePath, type Stamp, type Stamped } from './merge'
import { baseStampOf, syncKey, type SyncRecordType } from './syncState'
import type { Campaign, Character, Entry, Note } from './model'
import { completeNote, isCampaign, isCharacter, isNote } from './records'
import { isCustomEntry } from './libraryEntries'

/** The stamps of one record in a file. */
export type SyncInfo = { stamps: Record<string, Stamp>; base: Stamp; seen: Record<string, Stamp> }

/** Who wrote a file. */
export type Writer = { device: string; role: 'gm' | 'player' }

/** The `sync` part of a character, campaign or steading file. */
export type FileSync = {
  writer: Writer
  appVersion: string
  contentVersion: string
  /** By "character:<id>", "campaign:<id>", "note:<id>", or "steading" (a steading file). */
  records: Record<string, SyncInfo>
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isStampMap = (value: unknown): value is Record<string, Stamp> => isObject(value) && Object.values(value).every((s) => typeof s === 'string')

export function isSyncInfo(value: unknown): value is SyncInfo {
  return isObject(value) && isStampMap(value.stamps) && typeof value.base === 'string' && isStampMap(value.seen)
}

/** The `sync` part of a file, if it is there and readable (a damaged one is ignored: the file merges as an old one). */
export function readSyncPart(value: unknown): FileSync | undefined {
  if (!isObject(value) || !isObject(value.records) || !isObject(value.writer)) return undefined
  const writer = value.writer as Partial<Writer>
  if (typeof writer.device !== 'string' || (writer.role !== 'gm' && writer.role !== 'player')) return undefined
  const records: Record<string, SyncInfo> = {}
  for (const [key, info] of Object.entries(value.records)) if (isSyncInfo(info)) records[key] = info
  return { writer: { device: writer.device, role: writer.role }, appVersion: String(value.appVersion ?? ''), contentVersion: String(value.contentVersion ?? ''), records }
}

/**
 * A record from a file with its stamps. Without stamps (a file from before Phase 11), every value
 * counts as changed when the record was last saved (`updatedAt`), or when the file was written.
 */
export function stampedFromFile<T extends { updatedAt?: string; createdAt?: string }>(record: T, info: SyncInfo | undefined, exportedAt?: string): Stamped<T> {
  if (info) return { record, stamps: info.stamps, base: info.base, seen: info.seen }
  return { record, stamps: {}, base: baseStampOf(record.updatedAt || record.createdAt ? record : { updatedAt: exportedAt }), seen: {} }
}

/** The sync info of a record, as written into a file. */
export const infoOf = (stamped: Stamped<unknown>): SyncInfo => ({ stamps: stamped.stamps, base: stamped.base, seen: stamped.seen })

/**
 * A character from another device with renamed content ids carried over, in its values and in its
 * stamps (a stamp on "/values/<old reference>" moves to the new reference with the value).
 */
export function migrateStampedCharacter(stamped: Stamped<Character>, renames: Renames = contentRenames): Stamped<Character> {
  const record = migrateCharacter(stamped.record, renames).character
  const references = Object.keys(stamped.stamps).filter((path) => path.startsWith('/values/')).map((path) => pathSegments(path)[1])
  if (!references.length) return { ...stamped, record }
  // The same renames run over the stamped references (each value its own old reference, so the new key
  // tells where it went).
  const probe = migrateCharacter({ ...stamped.record, values: Object.fromEntries(references.map((r) => [r, `\u0000${r}`])) }, renames).character.values
  const moved = new Map<string, string>()
  for (const [key, value] of Object.entries(probe)) if (typeof value === 'string' && value.startsWith('\u0000')) moved.set(value.slice(1), key)
  const stamps: Record<string, Stamp> = {}
  for (const [path, stamp] of Object.entries(stamped.stamps)) {
    const segments = pathSegments(path)
    if (segments[0] === 'values' && segments.length >= 2 && moved.has(segments[1])) {
      const rest = segments.slice(2).reduce((p, s) => childPath(p, s), '')
      stamps[valuePath(moved.get(segments[1])!) + rest] = stamp
    } else stamps[path] = stamp
  }
  return { ...stamped, record, stamps }
}

// --- The sync file (the envelope of SYNC_CONCEPT.md 5.2) -------------------------------------------

export const syncFileFormat = 'stonetop-companion/sync'
export const syncFileVersion = 1

/** One record in a sync file. A campaign may be sent in part (e.g. only its steading): what's left out stays as it is. */
export type SyncEntry = { type: SyncRecordType; record: Character | Campaign | Note } & SyncInfo

export type SyncFile = {
  format: typeof syncFileFormat
  version: number
  appVersion: string
  contentVersion: string
  writer: Writer
  writtenAt: string
  /** The campaign the records belong to. */
  campaign: { id: string; name: string }
  /** Whom it was made for: the GM (a player's changes) or the players (the GM's, without anything GM-only). */
  for: 'gm' | 'players'
  records: SyncEntry[]
  /** Custom entries the characters use, so they show on the other device. */
  library?: Entry[]
}

export class SyncFileError extends Error {
  constructor(readonly reason: 'not-json' | 'not-a-sync-file' | 'newer-version' | 'damaged') {
    super(reason)
  }
}

export function makeSyncFile(file: Omit<SyncFile, 'format' | 'version'>): string {
  const full: SyncFile = { format: syncFileFormat, version: syncFileVersion, ...file }
  return `${JSON.stringify(full, null, 2)}\n`
}

/**
 * Reads a sync file, checking every record first (a damaged file is refused as a whole). A newer
 * version is refused ("update the app"). Characters get renamed content ids carried over.
 */
export function readSyncFile(text: string): SyncFile {
  let data: Partial<SyncFile>
  try {
    data = JSON.parse(text)
  } catch {
    throw new SyncFileError('not-json')
  }
  if (data?.format !== syncFileFormat) throw new SyncFileError('not-a-sync-file')
  if (typeof data.version !== 'number' || data.version > syncFileVersion) throw new SyncFileError('newer-version')
  const writer = readSyncPart({ writer: data.writer, records: {} })?.writer
  const campaign = data.campaign
  if (!writer || !isObject(campaign) || typeof campaign.id !== 'string' || typeof campaign.name !== 'string' || !Array.isArray(data.records)) throw new SyncFileError('damaged')
  if (data.for !== 'gm' && data.for !== 'players') throw new SyncFileError('damaged')
  const records: SyncEntry[] = []
  for (const raw of data.records as unknown[]) {
    if (!isObject(raw) || !isSyncInfo(raw)) throw new SyncFileError('damaged')
    const entry = raw as Record<string, unknown> & SyncInfo
    const info = { stamps: entry.stamps, base: entry.base, seen: entry.seen }
    if (entry.type === 'character' && isCharacter(entry.record)) {
      const migrated = migrateStampedCharacter({ record: { ...entry.record, campaignId: campaign.id }, ...info })
      records.push({ type: 'character', ...infoOf(migrated), record: migrated.record })
    } else if (entry.type === 'campaign' && isObject(entry.record) && entry.record.id === campaign.id && (entry.record.steading === undefined || isObject(entry.record.steading))) {
      records.push({ type: 'campaign', record: entry.record as unknown as Campaign, ...info })
    } else if (entry.type === 'note' && isNote(entry.record)) {
      records.push({ type: 'note', record: { ...completeNote(entry.record), campaignId: campaign.id }, ...info })
    } else throw new SyncFileError('damaged')
  }
  return {
    format: syncFileFormat,
    version: data.version,
    appVersion: String(data.appVersion ?? ''),
    contentVersion: String(data.contentVersion ?? ''),
    writer,
    writtenAt: String(data.writtenAt ?? ''),
    campaign: { id: campaign.id, name: campaign.name },
    for: data.for,
    records,
    library: Array.isArray(data.library) ? data.library.filter(isCustomEntry) : [],
  }
}

// --- What goes to players ---------------------------------------------------------------------------

/** The parts of a campaign players get (and may change): its name and the steading. Never boards, the fight or anything else GM-only. */
export const campaignPartsForPlayers = ['name', 'steading'] as const
/** The parts a player sends back: the steading (players may change it). Their own campaign name stays theirs. */
export const campaignPartsFromPlayer = ['steading'] as const

/** A campaign cut to some of its parts, with only the stamps of those parts (nothing else leaks). */
export function campaignPart(stamped: Stamped<Campaign>, parts: readonly string[]): SyncEntry {
  const record = { id: stamped.record.id } as Record<string, unknown>
  for (const part of parts) if ((stamped.record as Record<string, unknown>)[part] !== undefined) record[part] = (stamped.record as Record<string, unknown>)[part]
  const stamps = Object.fromEntries(Object.entries(stamped.stamps).filter(([path]) => parts.includes(pathSegments(path)[0] ?? '')))
  return { type: 'campaign', record: record as unknown as Campaign, stamps, base: stamped.base, seen: stamped.seen }
}

/** The key of a record in a file's `sync.records`. */
export const fileSyncKey = syncKey

/** Whether a file was made by a device with other book content (renamed ids were carried over; texts may differ). */
export const otherContent = (mine: string, theirs: string): boolean => !!mine && !!theirs && mine !== theirs

/** Whether a value in a campaign is a valid campaign once merged (the import checks what it writes). */
export const mergedCampaignIsValid = (campaign: unknown): campaign is Campaign => isCampaign(campaign)
