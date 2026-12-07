// ⇩ Export campaign and Import campaign (step 6.6): everything of a campaign you run in one file, to
// move it to another device. The file format is in core/exports.ts.
import { CampaignFileError, campaignEntriesUsed, makeCampaignFile, readCampaignFile } from '../core/exports'
import { exportFileName } from '../core/characterFile'
import type { Campaign } from '../core/model'
import { getEntry } from '../content/library'
import { loadCampaign, saveCampaign } from '../storage/campaignStore'
import { listCharacters, loadCharacter, saveCharacter } from '../storage/characterStore'
import { saveNote } from '../storage/noteStore'
import { t } from '../texts/texts'
import { download } from './characterFiles'
import { database } from './database'
import { takeInEntries } from './libraryFiles'

/** Downloads the campaign with its characters, notes and the custom entries it uses. */
export async function exportCampaign(campaignId: string): Promise<void> {
  const campaign = await loadCampaign(database, campaignId)
  if (!campaign) return
  const characters = await listCharacters(database, campaignId)
  const notes = await database.notes.where('campaignId').equals(campaignId).toArray()
  const library = campaignEntriesUsed(campaign, characters, notes, getEntry)
  download(exportFileName(campaign.name).replace(/\.stonetop\.json$/, '.campaign.json'), makeCampaignFile(campaign, characters, notes, library))
}

export type CampaignImport = {
  content: ReturnType<typeof readCampaignFile>
  /** The campaign of the same id already on this device. */
  existing?: Campaign
  /** Characters in the file that are already on this device (by id), with the name they have here. */
  clashes: { id: string; name: string; incomingName: string }[]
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
  return { content, existing, clashes }
}

/**
 * Imports a read campaign file: the custom entries first (one that differs from yours: asks), then the
 * campaign, its characters and notes, except the characters to keep as they are here (and their own
 * notes).
 */
export async function applyCampaignImport(read: CampaignImport, keep: string[] = []): Promise<Campaign> {
  const { content } = read
  if (content.library.length) await takeInEntries(content.library)
  await saveCampaign(database, content.campaign)
  for (const character of content.characters) if (!keep.includes(character.id)) await saveCharacter(database, character)
  for (const note of content.notes) {
    if (note.owner.type === 'character' && keep.includes(note.owner.characterId)) continue
    await saveNote(database, note)
  }
  return content.campaign
}
