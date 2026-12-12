// What every block on a sheet needs to know: the character's values, whether it may be changed,
// and how to change a value. A screen sets it once; the blocks below read it (no passing down by hand).
import { getContext, setContext } from 'svelte'
import type { BlockValue, Entry } from '../../core/model'
import type { FollowerStart } from '../../core/followerMaking'

export type SheetContext = {
  /** Everything ticked, filled in or counted, by reference (core/sheet.ts valueReference). */
  readonly values: Record<string, BlockValue>
  /** Only look, don't change (e.g. browsing a playbook without a character). */
  readonly readonly: boolean
  /** Changes one value; undefined clears it. */
  set(reference: string, value: BlockValue | undefined): void
  /** Looks up another entry, e.g. a move a playbook lists. */
  entry(id: string): Entry | undefined
  /** The character's playbook, if a character is open (moves taken from other playbooks need it). */
  readonly playbookId?: string
  /** The character's attached inserts (levelling up offers their moves too). */
  readonly insertIds?: string[]
  /** The arcana the character carries (their consequences change max HP or armor, core/moveEffects.ts). */
  readonly heldArcana?: string[]
  /** The character is still in guided creation (move counts aren't checked yet). */
  readonly creating?: boolean
  /** The character's campaign (steading rolls are prefilled from its steading, step 8.3). */
  readonly campaignId?: string
  /** The Prosperity from the campaign's steading (9.7): the Inventory's row follows it, read-only. */
  readonly prosperityFrom?: { value: number; lacking: boolean }
  /** Adds a follower to the character's Followers insert (an arcanum's or a move's, core/followerMaking.ts). */
  readonly addFollower?: (start: FollowerStart) => void
  /** No dice here (the search: its window would hide the result panel). */
  readonly noRolls?: boolean
}

const key = Symbol('sheet')

/** Called by a screen: the blocks below it use this sheet. */
export function provideSheet(sheet: SheetContext): void {
  setContext(key, sheet)
}

/** Called by a block: the sheet it belongs to. */
export function useSheet(): SheetContext {
  return getContext<SheetContext>(key)
}
