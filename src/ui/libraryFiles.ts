// Passing custom entries on as a file and taking them in (step 5.4): an arcanum for a player, or the
// whole library to another device. The file format itself is in core/libraryEntries.ts.
import { LibraryFileError, makeLibraryFile, readLibraryFile, sortIncoming } from '../core/libraryEntries'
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
  const { added, changed } = sortIncoming(incoming, getEntry)
  const replace = changed.length > 0 && confirm(t('library.replaceConfirm', { count: String(changed.length), names: changed.map((e) => e.name.en).join(', ') }))
  const taken = [...added, ...(replace ? changed : [])]
  for (const entry of taken) await saveCustom(entry)
  return taken.length
}

/** Imports a library file. Returns how many entries came in, or the text of what went wrong. */
export async function importLibraryFile(file: File): Promise<{ imported: number } | { error: string }> {
  let entries: Entry[]
  try {
    entries = readLibraryFile(await file.text())
  } catch (error) {
    return { error: t(`library.error.${error instanceof LibraryFileError ? error.reason : 'damaged'}`) }
  }
  return { imported: await takeInEntries(entries) }
}
