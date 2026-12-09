// Character files: export one or more characters (with their own notes) and import them again,
// e.g. to give the GM a copy, to make a backup, or to move to another device (CHARACTER_SHEET.md 2).
// Plain JSON, so it can be opened and checked by hand. No saving or downloading here.
import { newId, nowText } from './ids'
import type { Character, Entry, Note } from './model'
import { isCustomEntry } from './libraryEntries'
import { completeNote, isCharacter, isNote } from './records'
import { migrateCharacter } from './idMigration'
import { readSyncPart, type FileSync } from './syncFile'

/** What the file says it is, so other files are refused. */
export const characterFileFormat = 'stonetop-companion/characters'
/** The file layout's version; a later layout gets a higher number and this app refuses it. */
export const characterFileVersion = 1

export type CharacterFile = {
  format: typeof characterFileFormat
  version: number
  exportedAt: string
  characters: Character[]
  /**
   * The characters' own session notes: only in your own backup of everything (decided 2026-12-06, the
   * user: a player's notes are private, not in a character file given to anyone). Never GM notes.
   */
  notes: Note[]
  /**
   * The custom entries from your library the characters use (a custom arcanum, playbook or item), so
   * they show on the other device too (step 5.4). Left out when there are none.
   */
  library?: Entry[]
  /** The characters' stamps and who wrote the file (Phase 11.2): an import merges by them. Older files have none. */
  sync?: FileSync
}

/** Builds the file's text. Only the characters' own notes are included, never the GM's. */
export function makeCharacterFile(characters: Character[], notes: Note[] = [], library: Entry[] = [], sync?: FileSync): string {
  const ids = new Set(characters.map((c) => c.id))
  const file: CharacterFile = {
    format: characterFileFormat,
    version: characterFileVersion,
    exportedAt: nowText(),
    characters,
    notes: notes.filter((note) => note.owner.type === 'character' && ids.has(note.owner.characterId)),
    ...(library.length ? { library } : {}),
    ...(sync ? { sync } : {}),
  }
  return `${JSON.stringify(file, null, 2)}\n`
}

/** Why a file can't be imported; the screen shows the matching text. */
export class CharacterFileError extends Error {
  constructor(readonly reason: 'not-json' | 'not-a-character-file' | 'newer-version' | 'damaged') {
    super(reason)
  }
}

/** Reads a file's text; throws a CharacterFileError when it isn't a character file this app can read. */
export function readCharacterFile(text: string): { characters: Character[]; notes: Note[]; library: Entry[]; sync?: FileSync; exportedAt?: string } {
  let data: Partial<CharacterFile>
  try {
    data = JSON.parse(text)
  } catch {
    throw new CharacterFileError('not-json')
  }
  if (data?.format !== characterFileFormat) throw new CharacterFileError('not-a-character-file')
  if (typeof data.version !== 'number' || data.version > characterFileVersion) throw new CharacterFileError('newer-version')
  if (!Array.isArray(data.characters) || !data.characters.every(isCharacter)) throw new CharacterFileError('damaged')
  if (data.notes !== undefined && (!Array.isArray(data.notes) || !data.notes.every(isNote))) throw new CharacterFileError('damaged')
  return {
    characters: data.characters.map((c) => migrateCharacter(c).character),
    notes: Array.isArray(data.notes) ? data.notes.map(completeNote) : [],
    // Entries that are not readable custom entries are left out rather than refusing the characters.
    library: Array.isArray(data.library) ? data.library.filter(isCustomEntry) : [],
    sync: readSyncPart(data.sync),
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : undefined,
  }
}

/**
 * Makes an imported character fit this device: it joins the chosen campaign. As a copy it gets
 * new ids (for itself, its carried items and its notes), so it sits next to the one already here.
 */
export function prepareImport(character: Character, notes: Note[], campaignId: string, asCopy: boolean): { character: Character; notes: Note[] } {
  const own = notes.filter((note) => note.owner.type === 'character' && note.owner.characterId === character.id)
  if (!asCopy) {
    return { character: { ...character, campaignId, lastTab: character.lastTab ?? 'sheet' }, notes: own.map((note) => ({ ...note, campaignId })) }
  }
  const id = newId()
  return {
    character: { ...character, id, campaignId, inventory: character.inventory.map((item) => ({ ...item, id: newId() })) },
    notes: own.map((note) => ({ ...note, id: newId(), campaignId, owner: { type: 'character', characterId: id } })),
  }
}

/** A file name for an export: the name without odd characters, e.g. "brannoc.stonetop.json". */
export function exportFileName(name: string): string {
  const base = name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${base || 'characters'}.stonetop.json`
}

/** Days without a backup after which the app reminds you (TECHNICAL.md 5). */
export const backupReminderDays = 14

/**
 * Whether to remind about a backup: there are characters, something changed since the last backup,
 * and the last backup (or the first change, if there never was one) is older than the reminder days.
 */
export function backupDue(
  times: { lastBackupAt?: string; firstChangeAt?: string; lastChangeAt?: string; snoozedUntil?: string },
  now: Date,
): boolean {
  const { lastBackupAt, firstChangeAt, lastChangeAt, snoozedUntil } = times
  if (!lastChangeAt) return false
  if (snoozedUntil && now.toISOString() < snoozedUntil) return false
  if (lastBackupAt && lastBackupAt >= lastChangeAt) return false
  const since = new Date(lastBackupAt ?? firstChangeAt ?? lastChangeAt)
  return now.getTime() - since.getTime() >= backupReminderDays * 24 * 60 * 60 * 1000
}
