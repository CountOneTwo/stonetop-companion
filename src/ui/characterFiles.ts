// Exporting characters to a file and importing them again, for the start screen (step 2.3).
// The file format itself is in core/characterFile.ts.
import { CharacterFileError, exportFileName, makeCharacterFile, prepareImport, readCharacterFile } from '../core/characterFile'
import type { Character, Note } from '../core/model'
import { customEntriesUsed } from '../core/libraryEntries'
import { getEntry } from '../content/library'
import { changedEntries, entriesToTakeIn, showTakenEntries } from './libraryFiles'
import type { Entry } from '../core/model'
import { saveLibraryEntry } from '../storage/libraryStore'
import { loadCharacter, saveCharacter } from '../storage/characterStore'
import { listCharacterNotes, saveNote } from '../storage/noteStore'
import { t } from '../texts/texts'
import { database } from './database'
import { refreshStamps } from '../storage/syncStore'
import { syncKey } from '../core/syncState'
import { migrateStampedCharacter, stampedFromFile } from '../core/syncFile'
import type { Stamped } from '../core/merge'
import { findDeleted, mergeInto, mergeTables, newSummary, restoreKeys, showMergeNotice, type DeletedInFile, type MergeSummary } from './merging.svelte'
import { fileSyncOf } from './syncFiles'

/** Device setting: when everything was last exported (for the backup reminder). */
export const lastBackupPref = 'last-backup'
/** Device setting: "remind me later" until this time. */
export const backupSnoozePref = 'backup-snoozed-until'

/** Hands a text to the browser as a file download. */
export function download(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Exports characters with the custom entries they use. A player's session notes are private (step 6.7,
 * INTERFACE.md C1): they stay out of a character file unless you tick "Include my session notes"
 * (decided 2026-12-07, the user; off by default). The backup of everything is ui/backupFiles.ts.
 */
export async function exportCharacters(characters: Character[], withNotes = false): Promise<void> {
  const notes: Note[] = withNotes ? (await Promise.all(characters.map((c) => listCharacterNotes(database, c.id)))).flat() : []
  const name = characters.length === 1 ? characters[0].name : 'characters'
  // The stamps go with them (Phase 11.2), so the other side's import merges.
  const stamped: Record<string, Stamped<unknown>> = {}
  for (const c of characters) {
    const s = await refreshStamps(database, 'character', c.id)
    if (s) stamped[syncKey('character', c.id)] = s
  }
  for (const note of notes) {
    const s = await refreshStamps(database, 'note', note.id)
    if (s) stamped[syncKey('note', note.id)] = s
  }
  const campaign = characters[0] && (await database.campaigns.get(characters[0].campaignId))
  download(exportFileName(name), makeCharacterFile(characters, notes, customEntriesUsed(characters, getEntry), fileSyncOf(campaign?.role ?? 'play', stamped)))
}

/** Whether a character has session notes of their own (then exporting offers to include them). */
export async function hasNotes(characterId: string): Promise<boolean> {
  return (await listCharacterNotes(database, characterId)).length > 0
}

/** A read character file and what its window asks about. */
export type CharacterImport = {
  content: ReturnType<typeof readCharacterFile>
  /** Characters in the file that are on this device already (by id), with the name they have here. */
  here: { id: string; name: string }[]
  /** Custom entries in the file that differ from the ones in your library. */
  changedEntries: Entry[]
  /** Characters (and notes) in the file that were deleted on this device: they stay deleted unless ticked. */
  deleted: DeletedInFile[]
}

/** Reads a character file and finds what its import window has to ask (or the text of what went wrong). */
export async function readCharacterImport(text: string): Promise<CharacterImport | { error: string }> {
  let content: ReturnType<typeof readCharacterFile>
  try {
    content = readCharacterFile(text)
  } catch (error) {
    return { error: t(`import.error.${error instanceof CharacterFileError ? error.reason : 'damaged'}`) }
  }
  const here: CharacterImport['here'] = []
  for (const incoming of content.characters) {
    const existing = await loadCharacter(database, incoming.id)
    if (existing) here.push({ id: existing.id, name: existing.name || t('character.unnamed') })
  }
  const deleted = await findDeleted([...content.characters.map((record) => ({ type: 'character' as const, record })), ...content.notes.map((record) => ({ type: 'note' as const, record }))])
  return { content, here, changedEntries: changedEntries(content.library), deleted }
}

/** Whether a read character file needs its window (else it imports straight away). */
export const characterImportAsks = (read: CharacterImport, campaignCount: number): boolean =>
  campaignCount > 1 || read.here.length > 0 || read.changedEntries.length > 0 || read.deleted.length > 0

/**
 * Imports the characters of a read file into a campaign, as the window decided (decided 2026-12-09, the
 * user: the app's own window, Merge / Keep both / Cancel, instead of the browser's yes/no box):
 * - `merge`: a character already on this device is merged into it (Phase 11.2: for each value the
 *   newer one stays; it stays in its campaign); otherwise it comes in as a copy next to it;
 * - `replaceEntries`: custom entries that differ from yours replace them;
 * - `restore`: the ticked "Bring back anyway" of records deleted on this device (the rest stay deleted).
 * Everything is written together, or nothing (review 2026-12-09, finding 9). Returns how many were
 * imported and, when something merged, what the merge did.
 */
export async function applyCharacterImport(read: CharacterImport, campaignId: string, choice: { merge: boolean; replaceEntries?: boolean; restore?: string[] }): Promise<{ imported: number; summary?: MergeSummary }> {
  const restore = restoreKeys(read.deleted, choice.restore ?? [])
  const { content } = read
  const entries = entriesToTakeIn(content.library, choice.replaceEntries ?? false)
  const isHere = new Set(read.here.map((h) => h.id))
  const prepared: (ReturnType<typeof prepareImport> & { merge: boolean; asCopy: boolean })[] = []
  for (const incoming of content.characters) {
    const existing = isHere.has(incoming.id) && (await loadCharacter(database, incoming.id)) !== undefined
    const merge = existing && choice.merge
    const asCopy = existing && !merge
    prepared.push({ ...prepareImport(incoming, content.notes, campaignId, asCopy), merge, asCopy })
  }
  const summary = newSummary()
  const info = (key: string) => content.sync?.records[key]
  await database.transaction('rw', mergeTables(), async () => {
    for (const entry of entries) await saveLibraryEntry(database, entry)
    for (const { character, notes, merge, asCopy } of prepared) {
      if (asCopy) {
        // A copy has new ids: no stamps of its own yet (they start with its first change).
        await saveCharacter(database, character)
        for (const note of notes) await saveNote(database, note)
        continue
      }
      // Merged into the one here, or new with the file's stamps (so the next import merges precisely).
      const incoming = migrateStampedCharacter(stampedFromFile(character, info(syncKey('character', character.id)), content.exportedAt))
      const here = await loadCharacter(database, character.id)
      if (merge || !here) await mergeInto('character', incoming, summary, { restore: restore.has(syncKey('character', character.id)) })
      // A character deleted here that stays deleted takes its notes with it.
      if (!(await loadCharacter(database, character.id))) continue
      // A merged character stays in its campaign; its notes go with it.
      const notesCampaign = here?.campaignId ?? character.campaignId
      for (const note of notes) await mergeInto('note', stampedFromFile({ ...note, campaignId: notesCampaign }, info(syncKey('note', note.id)), content.exportedAt), summary, { restore: restore.has(syncKey('note', note.id)) })
    }
  })
  await showTakenEntries(entries)
  if (summary.clashes.length) showMergeNotice(summary)
  const imported = content.characters.length - read.deleted.filter((d) => d.key.startsWith('character:') && !restore.has(d.key)).length
  return { imported, ...(prepared.some((p) => p.merge) || summary.heldBack.length || summary.restored ? { summary } : {}) }
}
