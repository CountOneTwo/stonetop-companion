// Names-only mode on the Moves tab (step 8.5e, decided 2026-12-07, the user): with it switched on, each
// move card below shows only its name and its 🎲 (and a faint 🗒 if notes are linked) until unfolded.
// Which moves are unfolded is remembered per character. Cards outside the Moves tab never fold.
// Since 2026-12-12 every card on the Moves tab can fold (on() is true there); Names only decides
// whether they start folded.
import { getContext, setContext } from 'svelte'

export type Fold = {
  /** Whether names-only mode is on. */
  on(): boolean
  /** Whether this entry is unfolded. */
  open(entryId: string): boolean
  toggle(entryId: string): void
}

const key = Symbol('fold')

/** Called by the Moves tab. */
export function provideFold(fold: Fold): void {
  setContext(key, fold)
}

/** Called by a card: the fold state, or undefined where cards never fold. */
export function useFold(): Fold | undefined {
  return getContext<Fold | undefined>(key)
}
