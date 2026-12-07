// The steadings open on this device (step 8.3): each campaign's, loaded from its campaign record and
// saved back to it alone (database update of the steading field, so the GM's fight and boards, saved
// through their own copy, are left as they are). Typing saves after a short pause.
import { completeSteading, type Steading } from '../core/steading'
import { database } from './database'

class Steadings {
  /** By campaign id: the steading once loaded. */
  current: Record<string, Steading> = $state({})
  /** By campaign id: the campaign's name (for the steading file's name). */
  names: Record<string, string> = $state({})
  private timers = new Map<string, ReturnType<typeof setTimeout>>()

  /** Loads (again) a campaign's steading from the database. */
  async load(campaignId: string): Promise<void> {
    const campaign = await database.campaigns.get(campaignId)
    if (!campaign) return
    this.current[campaignId] = completeSteading(campaign.steading)
    this.names[campaignId] = campaign.name
  }

  /** Changes a campaign's steading; saved now, or after a short pause while typing (`soon`). */
  change(campaignId: string, next: Steading, soon = false): void {
    this.current[campaignId] = next
    clearTimeout(this.timers.get(campaignId))
    const save = () => {
      this.timers.delete(campaignId)
      const steading = JSON.parse(JSON.stringify(this.current[campaignId])) as Steading
      void database.campaigns.update(campaignId, { steading, updatedAt: new Date().toISOString() })
    }
    if (soon) this.timers.set(campaignId, setTimeout(save, 400))
    else save()
  }
}

export const steadings = new Steadings()
