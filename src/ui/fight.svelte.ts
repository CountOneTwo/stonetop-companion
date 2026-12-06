// The fight of the campaign you run that is open (step 6.4): its opponents, kept with the campaign.
// The GM screen and its characters' sheets open it; the finder's "Add to fight" adds to it.
import { updateCampaign } from '../core/campaigns'
import type { Campaign, Entry } from '../core/model'
import { addOpponents, type Opponent } from '../core/opponents'
import { saveCampaign } from '../storage/campaignStore'
import { database } from './database'

class Fight {
  campaign: Campaign | undefined = $state.raw()
  private owner: object | undefined

  get opponents(): Opponent[] {
    return this.campaign?.opponents ?? []
  }

  /** A screen opens the campaign's fight; call what it returns when the screen closes. */
  open(campaign: Campaign): () => void {
    const owner = {}
    this.owner = owner
    this.campaign = campaign
    return () => {
      // The next screen may have opened its own already: only let go of this one.
      if (this.owner !== owner) return
      this.owner = undefined
      this.campaign = undefined
    }
  }

  /** Sets the opponents and saves the campaign. */
  async set(opponents: Opponent[]): Promise<void> {
    if (!this.campaign) return
    this.campaign = updateCampaign(this.campaign, { opponents })
    await saveCampaign(database, this.campaign)
  }

  /** Adds `count` of a monster, with what was picked for them. */
  add(entry: Entry, count: number, picks: Record<string, string[]> = {}): Promise<void> {
    return this.set(addOpponents(this.opponents, entry, count, picks))
  }
}

export const fight = new Fight()
