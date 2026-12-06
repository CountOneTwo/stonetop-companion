// Rules for creating and changing a campaign. No saving here (that's storage/campaignStore.ts).
import { newId, nowText } from './ids'
import type { Campaign, CampaignRole } from './model'

/** Creates a new campaign in which you play or which you run. */
export function createCampaign(name: string, role: CampaignRole): Campaign {
  const now = nowText()
  return { id: newId(), name, role, createdAt: now, updatedAt: now }
}

/** Renames a campaign, changes your role in it, or the opponents of its fight. */
export function updateCampaign(campaign: Campaign, update: Partial<Pick<Campaign, 'name' | 'role' | 'opponents'>>): Campaign {
  return { ...campaign, ...update, updatedAt: nowText() }
}
