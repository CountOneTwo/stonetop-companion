// Moves that raise a stat (decided 2026-12-06, the user: replaces the free − / + on the stats).
// Every playbook has Improved Stat ("each time you take this move, increase one of your stats by 1
// (to a max of +2)", up to 3 times) and Superior Stat (level 6+, +1 to a max of +3); nothing else in
// the books raises a stat. Ticking such a move asks which stat; the +1 goes onto the score and the
// stat is remembered with the move (one per tick, at `<box reference>:raised`), so unticking takes
// the last +1 off again.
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

const statsReference = (playbook: Entry) => {
  const block = playbook.blocks.find((b): b is StatsBlock => b.type === 'stats')
  return block ? valueReference(playbook.id, block.id) : undefined
}

/** The stats that can be raised: given a score, and below the move's maximum. */
export function raisableStats(playbook: Entry, values: Values, max: number): StatKey[] {
  const reference = statsReference(playbook)
  if (!reference) return []
  return statPairs.flat().filter((stat) => {
    const score = values[statReference(reference, stat)]
    return typeof score === 'number' && score < max
  })
}

const raisedOf = (values: Values, boxReference: string): string[] => {
  const value = values[raisedReference(boxReference)]
  return Array.isArray(value) ? value : []
}

/** Taking the move once more, raising `stat` by 1 (never past the maximum). */
export function raiseChanges(entry: Entry, box: CheckboxBlock, playbook: Entry, values: Values, stat: StatKey): ValueChange[] {
  const boxReference = valueReference(entry.id, box.id)
  const reference = statsReference(playbook)
  const max = statRaiseMax(entry) ?? 3
  const score = reference ? values[statReference(reference, stat)] : undefined
  if (!reference || typeof score !== 'number') return []
  const count = timesTicked(values[boxReference], box.startsChecked) + 1
  return [
    [boxReference, (box.timesTakeable ?? 1) === 1 ? true : count],
    [statReference(reference, stat), Math.min(max, score + 1)],
    [raisedReference(boxReference), [...raisedOf(values, boxReference), stat]],
  ]
}

/** Untaking the move once: the last stat it raised goes down by 1 again. */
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
    if (typeof score === 'number') changes.push([statReference(reference, last), score - 1])
    changes.push([raisedReference(boxReference), raised.slice(0, -1)])
  }
  return changes
}
