// "Back up everything" (code review 2026-12-09, finding 1): one file with everything on this device:
// every campaign as it is (its steading, boards and fight), every character, every note (the GM's and
// the players' own) and the whole custom library. Restoring it brings all of it back as it was, each
// character in its own campaign. Older backups (character files, "stonetop-companion/characters") are
// still read by the character import. No saving or downloading here.
import { nowText } from './ids'
import type { Campaign, Character, Entry, Note } from './model'
import { isCustomEntry } from './libraryEntries'
import { completeNote, isCampaign, isCharacter, isNote } from './records'
import { migrateCharacter } from './idMigration'

export const backupFileFormat = 'stonetop-companion/backup'
/** The file layout's version; a later layout gets a higher number and this app refuses it. */
export const backupFileVersion = 1

/** A record deleted on the device the backup was made on (its tombstone), so it stays deleted where the backup is restored. */
export type BackupTombstone = { type: 'campaign' | 'character' | 'note'; id: string; stamp: string }

export type BackupContent = {
  campaigns: Campaign[]
  characters: Character[]
  notes: Note[]
  library: Entry[]
  /** Optional (decided 2026-12-09: deleted stays deleted); an older app ignores it. */
  deleted?: BackupTombstone[]
}

const isTombstone = (value: unknown): value is BackupTombstone => {
  const v = value as Partial<BackupTombstone> | null
  return typeof v === 'object' && v !== null && (v.type === 'campaign' || v.type === 'character' || v.type === 'note') && typeof v.id === 'string' && typeof v.stamp === 'string'
}

export type BackupFile = BackupContent & { format: typeof backupFileFormat; version: number; exportedAt: string }

/** Builds the file's text. */
export function makeBackupFile(content: BackupContent): string {
  const file: BackupFile = { format: backupFileFormat, version: backupFileVersion, exportedAt: nowText(), ...content }
  return `${JSON.stringify(file, null, 2)}\n`
}

/** Why a backup can't be restored; the screen shows the matching text. */
export class BackupFileError extends Error {
  constructor(readonly reason: 'not-json' | 'not-a-backup' | 'newer-version' | 'damaged') {
    super(reason)
  }
}

/** Reads a backup's text, checking every record first: a damaged file is refused as a whole. */
export function readBackupFile(text: string): BackupContent & { exportedAt?: string } {
  let data: Partial<BackupFile>
  try {
    data = JSON.parse(text)
  } catch {
    throw new BackupFileError('not-json')
  }
  if (data?.format !== backupFileFormat) throw new BackupFileError('not-a-backup')
  if (typeof data.version !== 'number' || data.version > backupFileVersion) throw new BackupFileError('newer-version')
  const list = (value: unknown) => (Array.isArray(value) ? value : value === undefined ? [] : undefined)
  const campaigns = list(data.campaigns)
  const characters = list(data.characters)
  const notes = list(data.notes)
  const library = list(data.library)
  if (!campaigns?.every(isCampaign) || !characters?.every(isCharacter) || !notes?.every(isNote) || !library?.every(isCustomEntry)) {
    throw new BackupFileError('damaged')
  }
  // Tombstones are a help, not a must: a damaged one is left out instead of refusing the backup.
  const deleted = Array.isArray(data.deleted) ? data.deleted.filter(isTombstone) : []
  return {
    campaigns,
    characters: characters.map((c) => migrateCharacter(c).character),
    notes: notes.map(completeNote),
    library,
    ...(deleted.length ? { deleted } : {}),
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : undefined,
  }
}

/** How many of a backup's records are on this device already (by id), and how many are new. */
export function backupClashes(content: BackupContent, here: { campaigns: Set<string>; characters: Set<string>; notes: Set<string>; library: Set<string> }): { clashing: number; added: number } {
  const counts = [
    ...content.campaigns.map((c) => here.campaigns.has(c.id)),
    ...content.characters.map((c) => here.characters.has(c.id)),
    ...content.notes.map((n) => here.notes.has(n.id)),
    ...content.library.map((e) => here.library.has(e.id)),
  ]
  const clashing = counts.filter(Boolean).length
  return { clashing, added: counts.length - clashing }
}

/**
 * What to write when restoring. `replace`: the backup's version of every record replaces the one here.
 * `keep`: what's on this device stays; only records it doesn't have yet are added.
 */
export function recordsToRestore(content: BackupContent, here: { campaigns: Set<string>; characters: Set<string>; notes: Set<string>; library: Set<string> }, mode: 'replace' | 'keep'): BackupContent {
  if (mode === 'replace') return content
  return {
    ...(content.deleted ? { deleted: content.deleted } : {}),
    campaigns: content.campaigns.filter((c) => !here.campaigns.has(c.id)),
    characters: content.characters.filter((c) => !here.characters.has(c.id)),
    notes: content.notes.filter((n) => !here.notes.has(n.id)),
    library: content.library.filter((e) => !here.library.has(e.id)),
  }
}

/**
 * When something on the device last changed, and when the first thing was made (for the backup
 * reminder): campaigns (their steading, boards and fight change their time), characters and notes.
 */
export function changeTimes(records: { createdAt?: string; updatedAt?: string }[]): { firstChangeAt?: string; lastChangeAt?: string } {
  const created = records.map((r) => r.createdAt).filter((t): t is string => !!t).sort()
  const updated = records.map((r) => r.updatedAt ?? r.createdAt).filter((t): t is string => !!t).sort()
  return { firstChangeAt: created[0], lastChangeAt: updated.at(-1) }
}
