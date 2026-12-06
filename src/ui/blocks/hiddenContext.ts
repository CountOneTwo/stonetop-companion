// How blocks the GM hides (an arcanum's second side, DATA_MODEL.md 7) are drawn below this point:
//   - 'spoiler' (the default, finder and reference): folded away under "Hidden side (spoiler, for the GM)";
//   - 'hidden' (an arcanum on a character, not revealed): left out; the card says something is hidden;
//   - 'shown' (revealed, or inside an opened spoiler): drawn like the rest.
// Decided 2026-12-06 (the user), step 5.3.
import { getContext, setContext } from 'svelte'

export type HiddenMode = 'spoiler' | 'hidden' | 'shown'

const key = Symbol('hidden')

/** Called by a card or spoiler: how the blocks below draw hidden parts. A getter, so it can change. */
export function provideHidden(mode: () => HiddenMode): void {
  setContext(key, mode)
}

/** Called by a block list: how to draw hidden parts here. */
export function useHidden(): () => HiddenMode {
  return getContext<(() => HiddenMode) | undefined>(key) ?? (() => 'spoiler')
}
