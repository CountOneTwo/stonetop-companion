// ⇩ Export campaign and Import campaign (step 6.6): everything of a campaign you run in one file, to
// move it to another device. The file format is in core/exports.ts.
import { CampaignFileError, campaignEntriesUsed, makeCampaignFile, readCampaignFile } from '../core/exports'
import { exportFileName } from '../core/characterFile'
import type { Campaign, Entry } from '../core/model'
import { getEntry } from '../content/library'
import { loadCampaign } from '../storage/campaignStore'
import { listCharacters, loadCharacter } from '../storage/characterStore'
import { saveLibraryEntry } from '../storage/libraryStore'
import { t } from '../texts/texts'
import { download } from './characterFiles'
import { database } from './database'
import { changedEntries, entriesToTakeIn, showTakenEntries } from './libraryFiles'
import { refreshStamps } from '../storage/syncStore'
import { syncKey } from '../core/syncState'
import { migrateStampedCharacter, stampedFromFile } from '../core/syncFile'
import type { Stamped } from '../core/merge'
import { findDeleted, mergeInto, mergeTables, newSummary, ownerOf, restoreKeys, showMergeNotice, type DeletedInFile, type MergeSummary } from './merging.svelte'
import { fileSyncOf } from './syncFiles'

/** Downloads the campaign with its characters, notes and the custom entries it uses. */
export async function exportCampaign(campaignId: string): Promise<void> {
  const made = await campaignFileText(campaignId)
  if (made) download(exportFileName(made.campaign.name).replace(/\.stonetop\.json$/, '.campaign.json'), made.text)
}

/** The campaign file's text (also the Drive file's core, Phase 12), and the records it holds by key. */
export async function campaignFileText(campaignId: string): Promise<{ campaign: Campaign; text: string; keys: Set<string> } | undefined> {
  const campaign = await loadCampaign(database, campaignId)
  if (!campaign) return undefined
  const characters = await listCharacters(database, campaignId)
  const notes = await database.notes.where('campaignId').equals(campaignId).toArray()
  const library = campaignEntriesUsed(campaign, characters, notes, getEntry)
  // The stamps go with it (Phase 11.2), so importing it on another device merges.
  const stamped: Record<string, Stamped<unknown>> = {}
  for (const [type, records] of [['campaign', [campaign]], ['character', characters], ['note', notes]] as const) {
    for (const record of records) {
      const s = await refreshStamps(database, type, record.id)
      if (s) stamped[syncKey(type, record.id)] = s
    }
  }
  return { campaign, text: makeCampaignFile(campaign, characters, notes, library, fileSyncOf(campaign.role, stamped)), keys: new Set(Object.keys(stamped)) }
}

export type CampaignImport = {
  content: ReturnType<typeof readCampaignFile>
  /** The campaign of the same id already on this device. */
  existing?: Campaign
  /** Characters in the file that are already on this device (by id), with the name they have here. */
  clashes: { id: string; name: string; incomingName: string }[]
  /** Custom entries in the file that differ from the ones in your library (replaced only if ticked). */
  changedEntries: Entry[]
  /** Records in the file deleted on this device: they stay deleted unless ticked (a deleted campaign: all of it). */
  deleted: DeletedInFile[]
}

/**
 * Reads a campaign file and finds what it would replace (decided 2026-12-07, the user: Import campaign
 * asks per character, with a tick to keep the one on this device).
 */
export async function readCampaignImport(text: string): Promise<CampaignImport | { error: string }> {
  let content: ReturnType<typeof readCampaignFile>
  try {
    content = readCampaignFile(text)
  } catch (error) {
    return { error: t(`campaignFile.error.${error instanceof CampaignFileError ? error.reason : 'damaged'}`) }
  }
  const existing = await loadCampaign(database, content.campaign.id)
  const clashes: CampaignImport['clashes'] = []
  for (const character of content.characters) {
    const here = await loadCharacter(database, character.id)
    if (here) clashes.push({ id: character.id, name: here.name, incomingName: character.name })
  }
  const deleted = await findDeleted([
    { type: 'campaign', record: content.campaign },
    ...content.characters.map((record) => ({ type: 'character' as const, record })),
    ...content.notes.map((record) => ({ type: 'note' as const, record })),
  ])
  return { content, existing, clashes, changedEntries: changedEntries(content.library), deleted }
}

/** Whether a read campaign file needs its window (else it imports straight away). */
export const campaignImportAsks = (read: CampaignImport): boolean => !!read.existing || read.clashes.length > 0 || read.changedEntries.length > 0 || read.deleted.length > 0

/**
 * Imports a read campaign file: the custom entries (one that differs from yours: asks first), the
 * campaign, its characters and notes, except the characters to keep as they are here (and their own
 * notes). What is already here is merged (Phase 11.2: for each value the newer one stays; this device
 * keeps its role), the rest added. All of it is written together, or nothing (review 2026-12-09, finding 9).
 */
export async function applyCampaignImport(read: CampaignImport, keep: string[] = [], options: { replaceEntries?: boolean; restore?: string[]; byStamps?: boolean } = {}): Promise<{ campaign: Campaign; summary: MergeSummary; stayedDeleted?: boolean }> {
  const { content } = read
  const summary = newSummary()
  const restore = restoreKeys(read.deleted, options.restore ?? [])
  const campaignKey = syncKey('campaign', content.campaign.id)
  if (read.deleted.some((d) => d.key === campaignKey) && !restore.has(campaignKey)) {
    // The campaign was deleted here and stays deleted (decided 2026-12-09): nothing of it comes in.
    summary.heldBack.push(content.campaign.name)
    return { campaign: content.campaign, summary, stayedDeleted: true }
  }
  const entries = entriesToTakeIn(content.library, options.replaceEntries ?? false)
  const info = (key: string) => content.sync?.records[key]
  await database.transaction('rw', mergeTables(), async () => {
    for (const entry of entries) await saveLibraryEntry(database, entry)
    await mergeInto('campaign', stampedFromFile(content.campaign, info(campaignKey), content.exportedAt), summary, { restore: restore.has(campaignKey) })
    for (const character of content.characters) {
      if (keep.includes(character.id)) continue
      const key = syncKey('character', character.id)
      await mergeInto('character', migrateStampedCharacter(stampedFromFile(character, info(key), content.exportedAt)), summary, { restore: restore.has(key), byStamps: options.byStamps })
    }
    for (const note of content.notes) {
      const owner = ownerOf(note)
      if (owner && keep.includes(owner)) continue
      // A note of a character that stays deleted stays out too.
      if (owner && !(await database.characters.get(owner))) continue
      const key = syncKey('note', note.id)
      await mergeInto('note', stampedFromFile(note, info(key), content.exportedAt), summary, { restore: restore.has(key), byStamps: options.byStamps })
    }
  })
  await showTakenEntries(entries)
  showMergeNotice(summary)
  return { campaign: (await loadCampaign(database, content.campaign.id)) ?? content.campaign, summary }
}
