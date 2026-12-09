// "Back up everything" and restoring it (code review 2026-12-09, finding 1): the file format is in
// core/backup.ts. A backup counts for the backup reminder.
import { BackupFileError, backupClashes, makeBackupFile, readBackupFile, recordsToRestore, type BackupContent } from '../core/backup'
import { exportFileName } from '../core/characterFile'
import { nowText } from '../core/ids'
import { idsHere, readEverything, writeEverything } from '../storage/backupStore'
import { t } from '../texts/texts'
import { download, lastBackupPref } from './characterFiles'
import { reloadCustomLibrary } from './customLibrary.svelte'
import { database } from './database'
import { savePref } from './devicePrefs'

/** Downloads everything on this device as one file. */
export async function exportBackup(): Promise<void> {
  const content = await readEverything(database)
  download(exportFileName(`backup-${nowText().slice(0, 10)}`).replace(/\.stonetop\.json$/, '.backup.json'), makeBackupFile(content))
  savePref(lastBackupPref, nowText())
}

export type BackupRestore = {
  content: BackupContent
  exportedAt?: string
  /** Records in the file that are on this device already, and records that are new here. */
  clashing: number
  added: number
}

/** Reads a backup file and counts what it would bring in or replace. */
export async function readBackupRestore(text: string): Promise<BackupRestore | { error: string }> {
  try {
    const { exportedAt, ...content } = readBackupFile(text)
    return { content, exportedAt, ...backupClashes(content, await idsHere(database)) }
  } catch (error) {
    return { error: t(`backupFile.error.${error instanceof BackupFileError ? error.reason : 'damaged'}`) }
  }
}

/** Restores a read backup, all or nothing: the file's records replace the ones here, or only new ones are added. */
export async function applyBackupRestore(read: BackupRestore, mode: 'replace' | 'keep'): Promise<number> {
  const records = recordsToRestore(read.content, await idsHere(database), mode)
  await writeEverything(database, records)
  await reloadCustomLibrary()
  return records.campaigns.length + records.characters.length + records.notes.length + records.library.length
}
