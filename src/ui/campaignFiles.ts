// ⇩ Export campaign and Import campaign (step 6.6): everything of a campaign you run in one file, to
// move it to another device. The file format is in core/exports.ts.
import { CampaignFileError, campaignEntriesUsed, makeCampaignFile, readCampaignFile } from '../core/exports'
import { exportFileName } from '../core/characterFile'
import type { Campaign } from '../core/model'
import { getEntry } from '../content/library'
import { loadCampaign, saveCampaign } from '../storage/campaignStore'
import { listCharacters, saveCharacter } from '../storage/characterStore'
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

/**
 * Imports a campaign file: the custom entries first (one that differs from yours: asks), then the
 * campaign, its characters and notes. A campaign with the same id is replaced only if the user says so.
 */
export async function importCampaignText(text: string): Promise<{ campaign: Campaign } | { error: string } | { cancelled: true }> {
  let content: ReturnType<typeof readCampaignFile>
  try {
    content = readCampaignFile(text)
  } catch (error) {
    return { error: t(`campaignFile.error.${error instanceof CampaignFileError ? error.reason : 'damaged'}`) }
  }
  const existing = await loadCampaign(database, content.campaign.id)
  if (existing && !confirm(t('campaignFile.replaceConfirm', { name: existing.name }))) return { cancelled: true }
  if (content.library.length) await takeInEntries(content.library)
  await saveCampaign(database, content.campaign)
  for (const character of content.characters) await saveCharacter(database, character)
  for (const note of content.notes) await saveNote(database, note)
  return { campaign: content.campaign }
}
