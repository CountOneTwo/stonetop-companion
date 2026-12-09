// Saving and loading campaigns. Creating and changing them is in core/campaigns.ts.
import type { Campaign } from '../core/model'
import type { AppDatabase } from './database'
import { markDeleted } from './syncStore'

/** Saves a new or changed campaign. */
export async function saveCampaign(database: AppDatabase, campaign: Campaign): Promise<void> {
  await database.campaigns.put(campaign)
}

/** All campaigns, sorted by name. */
export async function listCampaigns(database: AppDatabase): Promise<Campaign[]> {
  return database.campaigns.orderBy('name').toArray()
}

/** One campaign, or undefined if it doesn't exist. */
export async function loadCampaign(database: AppDatabase, campaignId: string): Promise<Campaign | undefined> {
  return database.campaigns.get(campaignId)
}

/** Deletes a campaign with all its characters, notes and change log. The screen asks first (INTERFACE.md C0). */
export async function deleteCampaign(database: AppDatabase, campaignId: string): Promise<void> {
  await database.transaction('rw', [database.campaigns, database.characters, database.notes, database.changes, database.sync], async () => {
    const characterIds = (await database.characters.where('campaignId').equals(campaignId).primaryKeys()) as string[]
    const noteIds = (await database.notes.where('campaignId').equals(campaignId).primaryKeys()) as string[]
    // Deleted stays deleted (decided 2026-12-09): a tombstone for each, so an imported file doesn't bring them back.
    const stamp = database.clock.tick()
    await markDeleted(database, 'campaign', [campaignId], stamp)
    await markDeleted(database, 'character', characterIds, stamp)
    await markDeleted(database, 'note', noteIds, stamp)
    await database.changes.where('recordId').anyOf([campaignId, ...characterIds]).delete()
    await database.characters.where('campaignId').equals(campaignId).delete()
    await database.notes.where('campaignId').equals(campaignId).delete()
    await database.campaigns.delete(campaignId)
  })
}
