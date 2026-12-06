// A campaign: the group everything else belongs to (docs/INTERFACE.md A0).
import type { Board } from '../boards'
import type { Opponent } from '../opponents'

/** Whether you play in this campaign or run it as GM (INTERFACE.md B1). */
export type CampaignRole = 'play' | 'run'

export type Campaign = {
  id: string
  name: string
  role: CampaignRole
  /** Times as ISO text, e.g. "2026-12-05T18:30:00.000Z". */
  createdAt: string
  updatedAt: string
  /** The opponents of the fight going on, in a campaign you run (step 6.4). */
  opponents?: Opponent[]
  /** The GM boards, in a campaign you run (step 6.3). */
  boards?: Board[]
}
