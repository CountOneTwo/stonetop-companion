// Merging records from files into this device (Phase 11.2): one place that reads the local copy with
// its stamps, merges the file's copy in, writes the result, and keeps what to tell the user:
// "Merged: 12 changes from the file, 2 kept from this device", a clash with "Use mine", and on a
// player's device what the GM changed on their character ("GM: HP 14 → 9").
// Call `mergeInto` inside one transaction over `mergeTables()`, so an import is all or nothing.
import { mergeRecord, type SyncRecordType } from '../core/syncState'
import { orderPath, withValueAt, type MergeResult, type Stamp, type Stamped } from '../core/merge'
import { nowText } from '../core/ids'
import { pathLabel, valueLabel } from '../core/changeLabels'
import type { Campaign, Character, Note } from '../core/model'
import { textIn } from '../core/model'
import { getEntry } from '../content/library'
import { putMerged, refreshStamps } from '../storage/syncStore'
import { bookLanguage } from '../texts/language.svelte'
import { t } from '../texts/texts'
import { database } from './database'
import { announceChange } from './otherTabs'

/** The tables an import that merges writes, for its one transaction. */
export const mergeTables = () => [database.campaigns, database.characters, database.notes, database.library, database.sync, database.changes]

/** A clash the user can undo with "Use mine": the value this device had before. */
export type ClashRef = { recordType: SyncRecordType; recordId: string; path: string; mine: unknown; label: string; kept: unknown }

/** What one import did, added up over its records. */
export type MergeSummary = { taken: number; kept: number; added: number; clashes: ClashRef[]; gm: string[] }
export const newSummary = (): MergeSummary => ({ taken: 0, kept: 0, added: 0, clashes: [], gm: [] })

const words = () => ({ name: t('merge.word.name'), steading: t('merge.word.steading'), item: t('merge.word.item'), inserts: t('merge.word.inserts') })

/** A changed path in plain words. */
function label(path: string, record: unknown): string {
  return pathLabel(path, record as Character, getEntry, bookLanguage(), words())
}

type AnyRecord = Character | Campaign | Note

/**
 * Merges an incoming copy into the record here (or adds it, with its stamps, when it isn't here) and
 * writes it. `gmNotice`: the file is the GM's and this is the player's own character (11.2 notice).
 */
export async function mergeInto<T extends AnyRecord>(recordType: SyncRecordType, incoming: Stamped<T>, summary: MergeSummary, options: { gmNotice?: boolean; prepareNew?: (record: T) => T } = {}): Promise<MergeResult<T> | undefined> {
  const local = (await refreshStamps(database, recordType, incoming.record.id)) as Stamped<T> | undefined
  if (!local) {
    const record = options.prepareNew ? options.prepareNew(incoming.record) : incoming.record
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

/** The line for the import message: "Merged: 12 changes from the file, 2 kept from this device." */
export function summaryText(summary: MergeSummary): string {
  const parts = [t('merge.summary', { taken: summary.taken, kept: summary.kept })]
  if (summary.added) parts.push(t('merge.added', { count: summary.added }))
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
