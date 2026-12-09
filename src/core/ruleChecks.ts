// Rule checks (RULE_CHECKS.md, step 4.1; decided 2026-12-05: warnings only, never blocks). A taken
// move whose requirements aren't met gets a warning with the reason; so do stats that can't come from
// the playbook's scores. The player can still do it: tables bend rules, after talking to the GM.
// Checked from the rule data in the content files:
//   - a move: the moves it requires (all, or one of them), the level, a stat, all marks of another
//     move; a move that replaces another while both are ticked; ticked more often than it can be taken;
//   - the stats: once all six have a score, they must be the playbook's scores, raised by 1 for each
//     Improved Stat taken (to a max of +2) and Superior Stat (to a max of +3), and changed by the boxes
//     that change a stat (Potential for Greatness +1, the Bittersweet Elixir −1; statRaise.ts).
// "Pick N" needs no check: a choice hides its other options once N are picked.
import type { BlockValue, CheckboxBlock, CheckboxRule, Entry, StatKey, StatsBlock } from './model'
import { keyNumbers, listedEntryIds, statReference, timesTicked, valueReference } from './sheet'
import { boxStatShift } from './statRaise'

type EntryOf = (id: string) => Entry | undefined

/** A broken rule: the key of its text and what goes into it (ids are turned into names on screen). */
export type RuleWarning = { key: string; level?: number; current?: number; stat?: StatKey; minimum?: number; ids?: string[]; count?: number; maximum?: number }

const boxOf = (entry: Entry | undefined) => (entry?.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)

/** Whether a move is taken; printed ticked (a starting move) counts only on its own playbook. */
export function isTaken(entry: Entry | undefined, values: Record<string, BlockValue>, playbook: Entry): boolean {
  const box = boxOf(entry)
  if (!entry || !box) return false
  const printed = !!box.startsChecked && listedEntryIds(playbook).includes(entry.id)
  return timesTicked(values[valueReference(entry.id, box.id)], printed) > 0
}

export function statOf(playbook: Entry, values: Record<string, BlockValue>, stat: StatKey): number | undefined {
  const stats = playbook.blocks.find((b): b is StatsBlock => b.type === 'stats')
  const value = stats ? values[statReference(valueReference(playbook.id, stats.id), stat)] : undefined
  return typeof value === 'number' ? value : undefined
}

/**
 * What a character lacks for a move's rule: level, moves required, a stat, all marks of another move.
 * Being of that playbook isn't checked (a move taken from another playbook waives it).
 */
export function unmetRequirements(rule: CheckboxRule | undefined, playbook: Entry, values: Record<string, BlockValue>, entryOf: EntryOf): RuleWarning[] {
  if (!rule) return []
  const out: RuleWarning[] = []
  const { level } = keyNumbers(playbook, values)
  if (rule.minimumLevel !== undefined && level < rule.minimumLevel) out.push({ key: 'rules.level', level: rule.minimumLevel, current: level })
  const missing = (rule.requires ?? []).filter((id) => !isTaken(entryOf(id), values, playbook))
  if (missing.length) out.push({ key: 'rules.requires', ids: missing })
  if (rule.requiresOneOf && !rule.requiresOneOf.some((id) => isTaken(entryOf(id), values, playbook))) out.push({ key: 'rules.requiresOneOf', ids: rule.requiresOneOf })
  if (rule.requiresStat && (statOf(playbook, values, rule.requiresStat.stat) ?? -Infinity) < rule.requiresStat.minimum) {
    out.push({ key: 'rules.stat', stat: rule.requiresStat.stat, minimum: rule.requiresStat.minimum })
  }
  if (rule.requiresAllMarks) {
    const other = entryOf(rule.requiresAllMarks)
    const box = boxOf(other)
    if (!other || !box || timesTicked(values[valueReference(other.id, box.id)], box.startsChecked) < (box.timesTakeable ?? 1)) {
      out.push({ key: 'rules.allMarks', ids: [rule.requiresAllMarks] })
    }
  }
  return out
}

/** The warnings for one ticked box of an entry (none while it isn't ticked). */
export function boxWarnings(entry: Entry, box: CheckboxBlock, playbook: Entry, values: Record<string, BlockValue>, entryOf: EntryOf): RuleWarning[] {
  const printed = !!box.startsChecked && listedEntryIds(playbook).includes(entry.id)
  const ticked = timesTicked(values[valueReference(entry.id, box.id)], printed)
  if (!ticked) return []
  const out = unmetRequirements(box.rule, playbook, values, entryOf)
  if (box.rule?.replaces && isTaken(entryOf(box.rule.replaces), values, playbook)) out.push({ key: 'rules.replaces', ids: [box.rule.replaces] })
  const most = box.timesTakeable ?? 1
  if (ticked > most) out.push({ key: 'rules.times', count: ticked, maximum: most })
  return out
}

const statKeys: StatKey[] = ['STR', 'DEX', 'INT', 'WIS', 'CON', 'CHA']

/** How often the playbook's Improved Stat and Superior Stat are taken. */
export function statMovesTaken(playbook: Entry, values: Record<string, BlockValue>, entryOf: EntryOf): { improved: number; superior: number } {
  const count = (suffix: string) => {
    const move = listedEntryIds(playbook).map(entryOf).find((e) => e?.id.endsWith(suffix))
    const box = boxOf(move)
    return move && box ? timesTicked(values[valueReference(move.id, box.id)], box.startsChecked) : 0
  }
  return { improved: count('/improved-stat'), superior: count('/superior-stat') }
}

/**
 * Whether the stats can come from the playbook's scores: once all six are given, each score (largest
 * first) is at least the matching starting score, they add up to the starting scores plus one per
 * Improved or Superior Stat taken, nothing is above +3, and +3 only with Superior Stat.
 */
export function statWarnings(playbook: Entry, values: Record<string, BlockValue>, entryOf: EntryOf): RuleWarning[] {
  const block = playbook.blocks.find((b): b is StatsBlock => b.type === 'stats')
  if (!block?.valuesToAssign) return []
  const scores = statKeys.map((stat) => statOf(playbook, values, stat))
  if (scores.some((s) => s === undefined)) return []
  const given = (scores as number[]).slice().sort((a, b) => b - a)
  const start = block.valuesToAssign.slice().sort((a, b) => b - a)
  const { improved, superior } = statMovesTaken(playbook, values, entryOf)
  const raised = given.reduce((a, b) => a + b, 0) - start.reduce((a, b) => a + b, 0)
  const { shift, lowered } = boxStatShift(values)
  const out: RuleWarning[] = []
  // A stat lowered (the Bittersweet Elixir) may go below its starting score.
  if ((!lowered && given.some((s, i) => s < start[i])) || raised !== improved + superior + shift) out.push({ key: 'rules.stats', count: improved + superior })
  const highest = given[0]
  if (highest > 3) out.push({ key: 'rules.statsMax', maximum: 3 })
  else if (highest === 3 && !superior && start[0] < 3) out.push({ key: 'rules.statsSuperior' })
  return out
}
