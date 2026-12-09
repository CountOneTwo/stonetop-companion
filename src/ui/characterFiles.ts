// Exporting characters to a file and importing them again, for the start screen (step 2.3).
// The file format itself is in core/characterFile.ts.
import { CharacterFileError, exportFileName, makeCharacterFile, prepareImport, readCharacterFile } from '../core/characterFile'
import { nowText } from '../core/ids'
import type { Character, Note } from '../core/model'
import { customEntriesUsed } from '../core/libraryEntries'
import { getEntry } from '../content/library'
import { entriesToTakeIn, showTakenEntries } from './libraryFiles'
import { saveLibraryEntry } from '../storage/libraryStore'
import { loadCharacter, saveCharacter } from '../storage/characterStore'
import { listCharacterNotes, saveNote } from '../storage/noteStore'
import { t } from '../texts/texts'
import { database } from './database'
import { savePref } from './devicePrefs'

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
 * Exports characters with the custom entries they use. Exporting all of them counts as a backup. A
 * player's session notes are private (step 6.7, INTERFACE.md C1): they stay out of a character file,
 * except in your own backup of everything, or when you tick "Include my session notes" (decided
 * 2026-12-07, the user; off by default).
 */
export async function exportCharacters(characters: Character[], isBackup: boolean, withNotes = false): Promise<void> {
  const notes: Note[] = isBackup || withNotes ? (await Promise.all(characters.map((c) => listCharacterNotes(database, c.id)))).flat() : []
  const name = isBackup ? `backup-${nowText().slice(0, 10)}` : characters.length === 1 ? characters[0].name : 'characters'
  download(exportFileName(name), makeCharacterFile(characters, notes, customEntriesUsed(characters, getEntry)))
  if (isBackup) savePref(lastBackupPref, nowText())
}

/** Whether a character has session notes of their own (then exporting offers to include them). */
export async function hasNotes(characterId: string): Promise<boolean> {
  return (await listCharacterNotes(database, characterId)).length > 0
}

/**
 * Imports the characters of a file into a campaign. A character that is already on this device is
 * replaced only if the user says so; otherwise it comes in as a copy next to it. Every question is
 * asked first; then everything is written together, or nothing (review 2026-12-09, finding 9).
 * Returns how many were imported, or the text of what went wrong.
 */
export async function importCharacters(file: File, campaignId: string): Promise<{ imported: number } | { error: string }> {
  let content: ReturnType<typeof readCharacterFile>
  try {
    content = readCharacterFile(await file.text())
  } catch (error) {
    return { error: t(`import.error.${error instanceof CharacterFileError ? error.reason : 'damaged'}`) }
  }
  // The custom entries they use (one that differs from yours: asks), and each character already here.
  const entries = entriesToTakeIn(content.library)
  const prepared: ReturnType<typeof prepareImport>[] = []
  for (const incoming of content.characters) {
    const existing = await loadCharacter(database, incoming.id)
    const asCopy = existing !== undefined && !confirm(t('import.replaceConfirm', { name: existing.name }))
    prepared.push(prepareImport(incoming, content.notes, campaignId, asCopy))
  }
  await database.transaction('rw', [database.library, database.characters, database.notes], async () => {
    for (const entry of entries) await saveLibraryEntry(database, entry)
    for (const { character, notes } of prepared) {
      await saveCharacter(database, character)
      for (const note of notes) await saveNote(database, note)
    }
  })
  await showTakenEntries(entries)
  return { imported: content.characters.length }
}
