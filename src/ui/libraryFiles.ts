// Passing custom entries on as a file and taking them in (step 5.4): an arcanum for a player, or the
// whole library to another device. The file format itself is in core/libraryEntries.ts.
import { LibraryFileError, makeLibraryFile, readLibraryFileInfo, sortIncoming } from '../core/libraryEntries'
import { goesOnCharacter, makeGiveFile } from '../core/exports'
import { shownName } from '../core/arcana'
import { addInventoryItem } from '../core/characters'
import type { Character } from '../core/model'
import { applyCharacterChange } from '../storage/characterStore'
import { database } from './database'
import { exportFileName } from '../core/characterFile'
import type { Entry } from '../core/model'
import { getEntry } from '../content/library'
import { t } from '../texts/texts'
import { download } from './characterFiles'
import { saveCustom } from './customLibrary.svelte'

/** Downloads entries as a library file, named after the one entry or "library". */
export function exportEntries(entries: Entry[], name?: string): void {
  download(exportFileName(name ?? 'library').replace(/\.stonetop\.json$/, '.library.json'), makeLibraryFile(entries))
}

/**
 * Takes in custom entries (from a library file, or the ones a character file brought along): new ones
 * join the library; one that differs from the entry here replaces it only if the user says so.
 * Returns how many came in.
 */
export async function takeInEntries(incoming: Entry[]): Promise<number> {
  // A book entry (given by the GM) is on this device already.
  const { added, changed } = sortIncoming(incoming.filter((e) => e.source.type === 'custom'), getEntry)
  const replace = changed.length > 0 && confirm(t('library.replaceConfirm', { count: String(changed.length), names: changed.map((e) => e.name.en).join(', ') }))
  const taken = [...added, ...(replace ? changed : [])]
  for (const entry of taken) await saveCustom(entry)
  return taken.length
}

/** Reads a library file (or one entry given by the GM), or says what went wrong. */
export function readLibraryText(text: string): { entries: Entry[]; given: boolean; revealed: boolean } | { error: string } {
  try {
    return readLibraryFileInfo(text)
  } catch (error) {
    return { error: t(`library.error.${error instanceof LibraryFileError ? error.reason : 'damaged'}`) }
  }
}

/** Imports a library file. Returns how many entries came in, or the text of what went wrong. */
export async function importLibraryFile(file: File): Promise<{ imported: number } | { error: string }> {
  const read = readLibraryText(await file.text())
  if ('error' in read) return read
  return { imported: await takeInEntries(read.entries) }
}

/** ⇩ Give to player (step 6.6): one entry as a file, its hidden parts left out unless revealed. */
export function giveEntry(entry: Entry, reveal: boolean): void {
  const name = shownName(entry, reveal).en
  download(exportFileName(name).replace(/.stonetop.json$/, '.for-player.json'), makeGiveFile(entry, reveal))
}

/**
 * A given entry put straight onto a character (step 6.6): a custom one joins the library first, then a
 * carried copy goes to the Gear (an arcanum kept on the character, revealed if the GM revealed it).
 */
export async function giveToCharacter(entry: Entry, revealed: boolean, character: Character): Promise<boolean> {
  if (!goesOnCharacter(entry)) return false
  if (entry.source.type === 'custom') await takeInEntries([entry])
  if (!getEntry(entry.id)) return false
  const plain: Character = JSON.parse(JSON.stringify(character))
  await applyCharacterChange(database, addInventoryItem(plain, entry.id, entry.kind === 'arcanum' ? { equipped: true, revealed } : {}))
  return true
}
