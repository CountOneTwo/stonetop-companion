// The steadings open on this device (step 8.3): each campaign's, loaded from its campaign record and
// saved back to it alone (database update of the steading field, so the GM's fight and boards, saved
// through their own copy, are left as they are). Typing saves after a short pause.
import { completeSteading, type Steading } from '../core/steading'
import { database } from './database'
import { holdPendingSave } from './pendingSaves'
import { saving } from './saveStatus.svelte'
import { onOtherTabChange } from './otherTabs'

class Steadings {
  /** By campaign id: the steading once loaded. */
  current: Record<string, Steading> = $state({})
  /** By campaign id: the campaign's name (for the steading file's name). */
  names: Record<string, string> = $state({})
  /** By campaign id: how many changes were made here (a load that started before one is dropped). */
  private changes = new Map<string, number>()
  private timers = new Map<string, { timer: ReturnType<typeof setTimeout>; save: () => Promise<void>; release: () => void }>()

  /** Loads (again) a campaign's steading from the database. */
  async load(campaignId: string): Promise<void> {
    // Typing not saved yet: what is here is newer than the database (review 2026-12-09, finding 8).
    if (this.timers.has(campaignId)) return
    const before = this.changes.get(campaignId) ?? 0
    const campaign = await database.campaigns.get(campaignId)
    // Changed while it was reading: what is here is newer.
    if (!campaign || this.timers.has(campaignId) || (this.changes.get(campaignId) ?? 0) !== before) return
    this.current[campaignId] = completeSteading(campaign.steading)
    this.names[campaignId] = campaign.name
  }

  /** Saves typing still waiting for its pause now (before an import merges into the steading). */
  async flush(campaignId: string): Promise<void> {
    await this.timers.get(campaignId)?.save()
  }

  /** Changes a campaign's steading; saved now, or after a short pause while typing (`soon`). */
  change(campaignId: string, next: Steading, soon = false): void {
    this.current[campaignId] = next
    this.changes.set(campaignId, (this.changes.get(campaignId) ?? 0) + 1)
    const waiting = this.timers.get(campaignId)
    if (waiting) {
      clearTimeout(waiting.timer)
      waiting.release()
      this.timers.delete(campaignId)
    }
    const save = () => {
      const held = this.timers.get(campaignId)
      if (held) {
        clearTimeout(held.timer)
        held.release()
        this.timers.delete(campaignId)
      }
      const steading = JSON.parse(JSON.stringify(this.current[campaignId])) as Steading
      return saving('steading', () => database.campaigns.update(campaignId, { steading, updatedAt: new Date().toISOString() }), ['campaign', campaignId]).then(() => {}, () => {})
    }
    // Waiting saves are saved at once when the page is hidden or closed (ui/pendingSaves.ts).
    if (soon) this.timers.set(campaignId, { timer: setTimeout(save, 400), save, release: holdPendingSave(() => void save()) })
    else void save()
  }
}

export const steadings = new Steadings()

// Changed in another open copy of the app (review 2026-12-09, finding 4): the steadings loaded here are
// read again (`load` leaves one alone while typing in it is still waiting to be saved).
onOtherTabChange((kind, id) => {
  if (kind === 'campaign' && id in steadings.current) void steadings.load(id)
  if (kind === 'everything') for (const campaignId of Object.keys(steadings.current)) void steadings.load(campaignId)
})
