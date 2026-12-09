// Moves that raise a stat (decided 2026-12-06, the user: replaces the free − / + on the stats).
// Every playbook has Improved Stat ("each time you take this move, increase one of your stats by 1
// (to a max of +2)", up to 3 times) and Superior Stat (level 6+, +1 to a max of +3). Ticking such a
// move asks which stat; the +1 goes onto the score and the stat is remembered with the move (one per
// tick, at `<box reference>:raised`), so unticking takes the last +1 off again.
// The same for single boxes that change a stat (2026-12-09, moves that change numbers): the Would-be
// Hero's Potential for Greatness ("increase the stat you rolled by 1, to a max of +2", its first four
// boxes) and the Bittersweet Elixir's "Reduce STR, DEX, or CON by 1" (−1, down to −3).
import type { BlockValue, CheckboxBlock, Entry, StatKey, StatsBlock } from './model'
import type { ValueChange } from './creation'
import { statPairs, statReference, timesTicked, valueReference } from './sheet'

type Values = Record<string, BlockValue>

/** Where the stats raised by a move's box are kept: one stat per tick. */
export const raisedReference = (boxReference: string) => `${boxReference}:raised`

/** The highest score the move raises to, if it is a move that raises a stat. */
export function statRaiseMax(entry: Entry | undefined): number | undefined {
  if (!entry || entry.kind !== 'move' || !/\/(improved|superior)-stat$/.test(entry.id)) return undefined
  const text = entry.blocks.map((b) => (b.type === 'text' ? b.text.en : '')).join(' ')
  const max = /max(?:imum)? of \+(\d)/i.exec(text)
  return max ? Number(max[1]) : undefined
}

/** What ticking a box does to a stat: +1 up to a limit, or −1 down to one; `stats`: only these may change. */
export type StatChange = { step: 1 | -1; limit: number; stats?: StatKey[] }

const greatness = 'move/the-would-be-hero/potential-for-greatness'
/** Boxes of their own that change a stat (not a move's first box). */
const statBoxes: Record<string, StatChange> = {
  [`${greatness}#box-1`]: { step: 1, limit: 2 },
  [`${greatness}#box-2`]: { step: 1, limit: 2 },
  [`${greatness}#box-3`]: { step: 1, limit: 2 },
  [`${greatness}#box-4`]: { step: 1, limit: 2 },
  'arcanum/bittersweet-elixir#box-reduce-str-dex-or-con-by-1': { step: -1, limit: -3, stats: ['STR', 'DEX', 'CON'] },
}

/** What ticking this box of the entry does to a stat, if anything. */
export function statChangeOf(entry: Entry | undefined, box: CheckboxBlock): StatChange | undefined {
  if (!entry) return undefined
  const own = statBoxes[valueReference(entry.id, box.id)]
  if (own) return own
  const first = entry.blocks.find((b) => b.type === 'checkbox')
  const max = first?.id === box.id ? statRaiseMax(entry) : undefined
  return max === undefined ? undefined : { step: 1, limit: max }
}

/**
 * What the boxes of their own (Potential for Greatness, the Bittersweet Elixir) changed on the stats in
 * all: +1 per stat raised, −1 per stat lowered (for the stats check, ruleChecks.ts). `lowered`: any −1.
 */
export function boxStatShift(values: Values): { shift: number; lowered: boolean } {
  let shift = 0
  let lowered = false
  for (const [reference, change] of Object.entries(statBoxes)) {
    const count = raisedOf(values, reference).length
    shift += change.step * count
    if (change.step < 0 && count) lowered = true
  }
  return { shift, lowered }
}

const statsReference = (playbook: Entry) => {
  const block = playbook.blocks.find((b): b is StatsBlock => b.type === 'stats')
  return block ? valueReference(playbook.id, block.id) : undefined
}

/** The stats that can be changed: given a score, and below the maximum (lowering: above the limit). */
export function raisableStats(playbook: Entry, values: Values, max: number | StatChange): StatKey[] {
  const change: StatChange = typeof max === 'number' ? { step: 1, limit: max } : max
  const reference = statsReference(playbook)
  if (!reference) return []
  return statPairs.flat().filter((stat) => {
    if (change.stats && !change.stats.includes(stat)) return false
    const score = values[statReference(reference, stat)]
    return typeof score === 'number' && (change.step > 0 ? score < change.limit : score > change.limit)
  })
}

const raisedOf = (values: Values, boxReference: string): string[] => {
  const value = values[raisedReference(boxReference)]
  return Array.isArray(value) ? value : []
}

/** Taking the move once more, raising `stat` by 1 (never past the maximum; a lowering box: −1). */
export function raiseChanges(entry: Entry, box: CheckboxBlock, playbook: Entry, values: Values, stat: StatKey): ValueChange[] {
  const boxReference = valueReference(entry.id, box.id)
  const reference = statsReference(playbook)
  const change = statChangeOf(entry, box) ?? { step: 1, limit: 3 }
  const score = reference ? values[statReference(reference, stat)] : undefined
  if (!reference || typeof score !== 'number') return []
  const count = timesTicked(values[boxReference], box.startsChecked) + 1
  const after = change.step > 0 ? Math.min(change.limit, score + 1) : Math.max(change.limit, score - 1)
  return [
    [boxReference, (box.timesTakeable ?? 1) === 1 ? true : count],
    [statReference(reference, stat), after],
    [raisedReference(boxReference), [...raisedOf(values, boxReference), stat]],
  ]
}

/** Untaking the move once: the last stat it changed goes back by 1 again. */
export function lowerChanges(entry: Entry, box: CheckboxBlock, playbook: Entry, values: Values): ValueChange[] {
  const boxReference = valueReference(entry.id, box.id)
  const count = timesTicked(values[boxReference], box.startsChecked)
  if (count === 0) return []
  const raised = raisedOf(values, boxReference)
  const last = raised.at(-1) as StatKey | undefined
  const reference = statsReference(playbook)
  const changes: ValueChange[] = [[boxReference, (box.timesTakeable ?? 1) === 1 ? false : count - 1]]
  if (last && reference) {
    const score = values[statReference(reference, last)]
    const step = statChangeOf(entry, box)?.step ?? 1
    if (typeof score === 'number') changes.push([statReference(reference, last), score - step])
    changes.push([raisedReference(boxReference), raised.slice(0, -1)])
  }
  return changes
}
