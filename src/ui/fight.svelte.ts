// The campaign you run that is open (steps 6.4 and 6.3): the fight's opponents and the GM boards,
// both kept with the campaign and saved through this one copy of it (so neither overwrites the other).
// The GM screen and its characters' sheets open it; the finder's "Add to fight" and "Pin" add to it.
import { updateCampaign } from '../core/campaigns'
import type { Board } from '../core/boards'
import type { Campaign, Entry } from '../core/model'
import { addOpponents, type Opponent } from '../core/opponents'
import { database } from './database'
import { saving } from './saveStatus.svelte'
import { onOtherTabChange, reloadWhenIdle } from './otherTabs'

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
    // Changed in another open copy of the app (review 2026-12-09, finding 4): read it again.
    const stop = onOtherTabChange((kind, id) => {
      if (kind !== 'everything' && (kind !== 'campaign' || id !== campaign.id)) return
      reloadWhenIdle(() => this.pending > 0, () => {
        database.campaigns.get(campaign.id).then((fresh) => {
          if (fresh && this.owner === owner && this.pending === 0) this.campaign = fresh
        }).catch(() => {})
      })
    })
    return () => {
      stop()
      // The next screen may have opened its own already: only let go of this one.
      if (this.owner !== owner) return
      this.owner = undefined
      this.campaign = undefined
    }
  }

  get boards(): Board[] {
    return this.campaign?.boards ?? []
  }

  /** Changes the campaign (opponents, boards) and saves it. Saves run one after the other, in order. */
  private saving: Promise<void> = Promise.resolve()
  /** Saves not finished yet. */
  private pending = 0
  change(update: { opponents?: Opponent[]; boards?: Board[] }): Promise<void> {
    if (!this.campaign) return Promise.resolve()
    this.campaign = updateCampaign(this.campaign, JSON.parse(JSON.stringify(update)))
    const { id, updatedAt } = this.campaign
    const changed = JSON.parse(JSON.stringify(update)) as typeof update
    // Only the fields changed (step 8.3): the steading, saved on its own, stays as it is.
    // A failure is shown on screen (saveStatus); the next change tries again.
    this.pending++
    this.saving = this.saving
      .then(() => saving('campaign', () => database.campaigns.update(id, { ...changed, updatedAt }), ['campaign', id]))
      .then(() => {})
      .catch(() => {})
      .finally(() => this.pending--)
    return this.saving
  }

  /** Sets the opponents and saves the campaign. */
  set(opponents: Opponent[]): Promise<void> {
    return this.change({ opponents })
  }

  /** Sets the boards and saves the campaign. */
  setBoards(boards: Board[]): Promise<void> {
    return this.change({ boards })
  }

  /** Adds `count` of a monster, with what was picked for them. */
  add(entry: Entry, count: number, picks: Record<string, string[]> = {}): Promise<void> {
    return this.set(addOpponents(this.opponents, entry, count, picks))
  }
}

export const fight = new Fight()
