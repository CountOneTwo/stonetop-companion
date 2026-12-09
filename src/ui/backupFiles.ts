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
import { findDeleted, restoreKeys, type DeletedInFile } from './merging.svelte'
import { refreshStamps } from '../storage/syncStore'
import { syncKey, type SyncRecordType } from '../core/syncState'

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
  /** Records in the backup that were deleted on this device: they stay deleted unless ticked (decided 2026-12-09). */
  deleted: DeletedInFile[]
}

/** Reads a backup file and counts what it would bring in or replace. */
export async function readBackupRestore(text: string): Promise<BackupRestore | { error: string }> {
  try {
    const { exportedAt, ...content } = readBackupFile(text)
    const deleted = await findDeleted([
      ...content.campaigns.map((record) => ({ type: 'campaign' as const, record })),
      ...content.characters.map((record) => ({ type: 'character' as const, record })),
      ...content.notes.map((record) => ({ type: 'note' as const, record })),
    ])
    return { content, exportedAt, ...backupClashes(content, await idsHere(database)), deleted }
  } catch (error) {
    return { error: t(`backupFile.error.${error instanceof BackupFileError ? error.reason : 'damaged'}`) }
  }
}

/**
 * Restores a read backup, all or nothing: the file's records replace the ones here, or only new ones
 * are added. Records deleted on this device stay deleted unless their tick `restore` is on; those
 * brought back get stamps newer than their deletion.
 */
export async function applyBackupRestore(read: BackupRestore, mode: 'replace' | 'keep', restore: string[] = []): Promise<number> {
  const back = restoreKeys(read.deleted, restore)
  const stayDeleted = new Set(read.deleted.flatMap((d) => d.keys).filter((key) => !back.has(key)))
  const kept = <T extends { id: string }>(type: SyncRecordType, list: T[]) => list.filter((r) => !stayDeleted.has(syncKey(type, r.id)))
  const content = { ...read.content, campaigns: kept('campaign', read.content.campaigns), characters: kept('character', read.content.characters), notes: kept('note', read.content.notes) }
  const records = recordsToRestore(content, await idsHere(database), mode)
  await writeEverything(database, records)
  for (const key of back) {
    const [type, ...id] = key.split(':')
    await refreshStamps(database, type as SyncRecordType, id.join(':'))
  }
  await reloadCustomLibrary()
  return records.campaigns.length + records.characters.length + records.notes.length + records.library.length
}
