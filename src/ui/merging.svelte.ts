// Merging records from files into this device (Phase 11.2): one place that reads the local copy with
// its stamps, merges the file's copy in, writes the result, and keeps what to tell the user:
// "Merged: 12 changes from the file, 2 kept from this device", a clash with "Use mine", and on a
// player's device what the GM changed on their character ("GM: HP 14 → 9").
// Call `mergeInto` inside one transaction over `mergeTables()`, so an import is all or nothing.
import { deletedAt, isDeletedState, mergeRecord, restoredStamped, stampedOf, syncKey, type SyncRecordType } from '../core/syncState'
import { noteTitle } from '../core/notes'
import { merge, orderPath, withValueAt, type MergeResult, type Stamp, type Stamped } from '../core/merge'
import { nowText } from '../core/ids'
import { pathLabel, valueLabel } from '../core/changeLabels'
import type { Campaign, Character, Note } from '../core/model'
import { textIn } from '../core/model'
import { getEntry } from '../content/library'
import { deletedHere, loadSyncState, putMerged, refreshStamps } from '../storage/syncStore'
import { bookLanguage } from '../texts/language.svelte'
import { t } from '../texts/texts'
import { database } from './database'
import { announceChange } from './otherTabs'

/** The tables an import that merges writes, for its one transaction. */
export const mergeTables = () => [database.campaigns, database.characters, database.notes, database.library, database.sync, database.changes]

/** A clash the user can undo with "Use mine": the value this device had before. */
export type ClashRef = { recordType: SyncRecordType; recordId: string; path: string; mine: unknown; label: string; kept: unknown }

/**
 * What one import did, added up over its records. `heldBack`: records deleted on this device that the
 * file still held and that stayed deleted (their names); `restored`: ones brought back anyway.
 */
export type MergeSummary = { taken: number; kept: number; added: number; clashes: ClashRef[]; gm: string[]; heldBack: string[]; restored: number }
export const newSummary = (): MergeSummary => ({ taken: 0, kept: 0, added: 0, clashes: [], gm: [], heldBack: [], restored: 0 })

const words = () => ({ name: t('merge.word.name'), steading: t('merge.word.steading'), item: t('merge.word.item'), inserts: t('merge.word.inserts') })

/** A changed path in plain words. */
function label(path: string, record: unknown): string {
  return pathLabel(path, record as Character, getEntry, bookLanguage(), words())
}

type AnyRecord = Character | Campaign | Note

/** A record's name for the import message. */
const nameOf = (recordType: SyncRecordType, record: AnyRecord): string =>
  recordType === 'note' ? noteTitle(record as Note) : (record as Character | Campaign).name || t('character.unnamed')

/**
 * Merges an incoming copy into the record here (or adds it, with its stamps, when it isn't here) and
 * writes it. `gmNotice`: the file is the GM's and this is the player's own character (11.2 notice); as a
 * function, it tells per change whether the GM made it (Phase 13: the players' file has many writers).
 * A record deleted on this device stays deleted (decided 2026-12-09, the user), unless `restore`
 * ("Bring it back anyway" in the import window): then it comes back, newer than its tombstone.
 */
export async function mergeInto<T extends AnyRecord>(recordType: SyncRecordType, incoming: Stamped<T>, summary: MergeSummary, options: { gmNotice?: boolean | ((stamp: Stamp) => boolean); prepareNew?: (record: T) => T; restore?: boolean; byStamps?: boolean } = {}): Promise<MergeResult<T> | undefined> {
  const local = (await refreshStamps(database, recordType, incoming.record.id)) as Stamped<T> | undefined
  if (!local) {
    const state = await loadSyncState(database, recordType, incoming.record.id)
    const record = options.prepareNew ? options.prepareNew(incoming.record) : incoming.record
    if (isDeletedState(state) && options.byStamps) {
      // Drive sync (Phase 12): the tombstone merges like any copy. A change in the file newer than the
      // deletion brings the record back (as on the device that made it); otherwise it stays deleted, quietly.
      const result = merge(stampedOf(state, undefined as unknown as T), { ...incoming, record })
      if (result.merged.record === undefined) return undefined
      await putMerged(database, recordType, result.merged)
      summary.restored++
      return undefined
    }
    if (isDeletedState(state)) {
      if (!options.restore) {
        summary.heldBack.push(nameOf(recordType, incoming.record))
        return undefined
      }
      await putMerged(database, recordType, restoredStamped(state, { ...incoming, record }, database.clock.tick()))
      summary.restored++
      return undefined
    }
    await putMerged(database, recordType, { ...incoming, record })
    summary.added++
    return undefined
  }
  const result = mergeRecord(recordType, local, incoming as Stamped<T>)
  if (result.taken.length || result.keptHere.length || result.merged.stamps !== local.stamps) await putMerged(database, recordType, result.merged)
  summary.taken += result.taken.length
  summary.kept += result.keptHere.length
  for (const clash of result.clashes) {
    if (clash.winner !== 'incoming') continue
    summary.clashes.push({ recordType, recordId: incoming.record.id, path: clash.path, mine: clash.lost, kept: clash.kept, label: label(clash.path, local.record) })
  }
  if (options.gmNotice) {
    for (const change of result.taken) {
      if (change.path.endsWith(orderPath(''))) continue
      if (typeof options.gmNotice === 'function' && !options.gmNotice(change.stamp)) continue
      const isItem = /^\/inventory\/[^/]+$/.test(change.path)
      if (isItem) {
        const item = (change.after ?? change.before) as { entryId?: string } | undefined
        const name = item?.entryId ? textIn(getEntry(item.entryId)?.name ?? { en: item.entryId }, bookLanguage()) : t('merge.word.item')
        summary.gm.push(change.after ? t('merge.gmAdded', { name }) : t('merge.gmRemoved', { name }))
      } else summary.gm.push(t('merge.gmChange', { what: label(change.path, result.merged.record), from: valueLabel(change.before), to: valueLabel(change.after) }))
    }
  }
  return result
}

/**
 * Sets a campaign's name to the one from the GM's file (the players' campaign name always follows the
 * GM's, decided 2026-12-09), with the stamp it had there. Counts as a change from the file.
 */
export async function takeName(campaignId: string, name: string, stamp: Stamp, summary: MergeSummary): Promise<void> {
  const local = await refreshStamps(database, 'campaign', campaignId)
  if (!local || local.record.name === name) return
  await putMerged(database, 'campaign', { ...local, record: { ...local.record, name, updatedAt: nowText() }, stamps: { ...local.stamps, '/name': stamp } })
  summary.taken++
}

// --- Records deleted on this device (decided 2026-12-09, the user: deleted stays deleted) ----------

/** A record of a file that was deleted on this device: the import window offers "Bring it back anyway". */
export type DeletedInFile = {
  /** "character:<id>", … */
  key: string
  label: string
  /** When it was deleted (ISO time). */
  at: string
  /** The records that come back with it: itself, and for a character its deleted notes in the file (for a campaign everything deleted in the file). */
  keys: string[]
}

/**
 * The records of a file that were deleted on this device. A character's deleted notes go with it; a
 * deleted campaign takes its deleted characters and notes in the file with it (one tick for all).
 */
export async function findDeleted(records: { type: SyncRecordType; record: AnyRecord; label?: string }[]): Promise<DeletedInFile[]> {
  const keyOf = (r: { type: SyncRecordType; record: AnyRecord }) => syncKey(r.type, r.record.id)
  const deleted = await deletedHere(database, records.map(keyOf))
  if (!deleted.size) return []
  const entry = (r: { type: SyncRecordType; record: AnyRecord; label?: string }, keys: string[]): DeletedInFile => ({
    key: keyOf(r),
    label: r.label ?? nameOf(r.type, r.record),
    at: deletedAt(deleted.get(keyOf(r))!),
    keys,
  })
  const out: DeletedInFile[] = []
  const taken = new Set<string>()
  const isDeleted = (r: { type: SyncRecordType; record: AnyRecord }) => deleted.has(keyOf(r)) && !taken.has(keyOf(r))
  const campaignOf = (r: { record: AnyRecord }) => (r.record as Character | Note).campaignId
  for (const r of records) {
    if (r.type !== 'campaign' || !isDeleted(r)) continue
    const keys = [keyOf(r), ...records.filter((x) => x.type !== 'campaign' && deleted.has(keyOf(x)) && campaignOf(x) === r.record.id).map(keyOf)]
    keys.forEach((k) => taken.add(k))
    out.push(entry(r, keys))
  }
  for (const r of records) {
    if (r.type !== 'character' || !isDeleted(r)) continue
    const notes = records.filter((n) => n.type === 'note' && isDeleted(n) && ownerOf(n.record as Note) === r.record.id)
    const keys = [keyOf(r), ...notes.map(keyOf)]
    keys.forEach((k) => taken.add(k))
    out.push(entry(r, keys))
  }
  for (const r of records) if (r.type === 'note' && isDeleted(r)) out.push(entry(r, [keyOf(r)]))
  return out
}

/** The character a note belongs to (undefined for a GM note). */
export const ownerOf = (note: Note): string | undefined => (note.owner.type === 'character' ? note.owner.characterId : undefined)

/** The keys to bring back for the ticked entries of an import window. */
export const restoreKeys = (deleted: DeletedInFile[], ticked: string[]): Set<string> => new Set(deleted.filter((d) => ticked.includes(d.key)).flatMap((d) => d.keys))

/** The line for the import message: "Merged: 12 changes from the file, 2 kept from this device." */
export function summaryText(summary: MergeSummary): string {
  const parts = [t('merge.summary', { taken: summary.taken, kept: summary.kept })]
  if (summary.added) parts.push(t('merge.added', { count: summary.added }))
  if (summary.restored) parts.push(t('merge.restored', { count: summary.restored }))
  if (summary.heldBack.length) parts.push(t('merge.heldBack', { names: summary.heldBack.join(', ') }))
  if (summary.clashes.length) parts.push(t('merge.clashCount', { count: summary.clashes.length }))
  return parts.join(' ')
}

// --- The notice at the bottom (SaveBanner) ----------------------------------------------------------

export const mergeNotice = $state<{ clashes: ClashRef[]; gm: string[] }>({ clashes: [], gm: [] })

/** Shows the clashes ("Use mine") and the GM's changes of an import, if any. */
export function showMergeNotice(summary: MergeSummary): void {
  mergeNotice.clashes = summary.clashes
  mergeNotice.gm = summary.gm
}

export function dismissMergeNotice(): void {
  mergeNotice.clashes = []
  mergeNotice.gm = []
}

/**
 * "Use mine": puts this device's values back where the file's newer ones won. Each comes back as a
 * change made now (stamped after saving), so it wins the next merge too. All or nothing.
 */
export async function useMine(): Promise<void> {
  const clashes = $state.snapshot(mergeNotice.clashes) as ClashRef[]
  const changed = new Set<string>()
  await database.transaction('rw', mergeTables(), async () => {
    for (const clash of clashes) {
      const table = clash.recordType === 'character' ? database.characters : clash.recordType === 'campaign' ? database.campaigns : database.notes
      const record = (await table.get(clash.recordId)) as AnyRecord | undefined
      if (!record) continue
      const next = withValueAt(record, clash.path, clash.mine)
      if (next === record) continue
      await (table as unknown as { put(r: unknown): Promise<unknown> }).put({ ...next, updatedAt: new Date().toISOString() })
      changed.add(`${clash.recordType}:${clash.recordId}`)
    }
    for (const key of changed) {
      const [recordType, ...id] = key.split(':')
      await refreshStamps(database, recordType as SyncRecordType, id.join(':'))
    }
  })
  dismissMergeNotice()
  announceChange('everything')
}
