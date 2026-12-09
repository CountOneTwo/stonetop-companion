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
import { mergeInto, mergeTables, newSummary, showMergeNotice, type MergeSummary } from './merging.svelte'
import { fileSyncOf } from './syncFiles'

/** Downloads the campaign with its characters, notes and the custom entries it uses. */
export async function exportCampaign(campaignId: string): Promise<void> {
  const campaign = await loadCampaign(database, campaignId)
  if (!campaign) return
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
  download(exportFileName(campaign.name).replace(/\.stonetop\.json$/, '.campaign.json'), makeCampaignFile(campaign, characters, notes, library, fileSyncOf(campaign.role, stamped)))
}

export type CampaignImport = {
  content: ReturnType<typeof readCampaignFile>
  /** The campaign of the same id already on this device. */
  existing?: Campaign
  /** Characters in the file that are already on this device (by id), with the name they have here. */
  clashes: { id: string; name: string; incomingName: string }[]
  /** Custom entries in the file that differ from the ones in your library (replaced only if ticked). */
  changedEntries: Entry[]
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
  return { content, existing, clashes, changedEntries: changedEntries(content.library) }
}

/**
 * Imports a read campaign file: the custom entries (one that differs from yours: asks first), the
 * campaign, its characters and notes, except the characters to keep as they are here (and their own
 * notes). What is already here is merged (Phase 11.2: for each value the newer one stays; this device
 * keeps its role), the rest added. All of it is written together, or nothing (review 2026-12-09, finding 9).
 */
export async function applyCampaignImport(read: CampaignImport, keep: string[] = [], options: { replaceEntries?: boolean } = {}): Promise<{ campaign: Campaign; summary: MergeSummary }> {
  const { content } = read
  const entries = entriesToTakeIn(content.library, options.replaceEntries ?? false)
  const summary = newSummary()
  const info = (key: string) => content.sync?.records[key]
  await database.transaction('rw', mergeTables(), async () => {
    for (const entry of entries) await saveLibraryEntry(database, entry)
    await mergeInto('campaign', stampedFromFile(content.campaign, info(syncKey('campaign', content.campaign.id)), content.exportedAt), summary)
    for (const character of content.characters) {
      if (keep.includes(character.id)) continue
      await mergeInto('character', migrateStampedCharacter(stampedFromFile(character, info(syncKey('character', character.id)), content.exportedAt)), summary)
    }
    for (const note of content.notes) {
      if (note.owner.type === 'character' && keep.includes(note.owner.characterId)) continue
      await mergeInto('note', stampedFromFile(note, info(syncKey('note', note.id)), content.exportedAt), summary)
    }
  })
  await showTakenEntries(entries)
  showMergeNotice(summary)
  return { campaign: (await loadCampaign(database, content.campaign.id)) ?? content.campaign, summary }
}
