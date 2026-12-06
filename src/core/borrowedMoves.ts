// Moves taken from another playbook (decided 2026-12-06): the Heavy's Seasoned Warrior, the Marshal's
// Arts of War, the Ranger's Worldly and the Would-be Hero's Versatile each let you take a move from
// other playbooks, once per box ticked. For each box the player picks one; the picked move then counts
// as taken (its own box is ticked with it, so its choices and boxes work as anywhere else) and shows
// on the Moves tab. Offered: the moves of the playbooks named, for which the character otherwise
// qualifies (level, moves required, stat), never Improved or Superior Stat, none already taken.
import type { BlockValue, CheckboxBlock, CheckboxRule, Entry, StatKey, StatsBlock } from './model'
import { keyNumbers, listedEntryIds, statReference, timesTicked, valueReference } from './sheet'

type EntryOf = (id: string) => Entry | undefined

const boxOf = (entry: Entry | undefined) => (entry?.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)

/** Where the move picked for box `n` (from 0) of a borrowing move is stored. */
export function borrowReference(moveId: string, box: CheckboxBlock, n: number): string {
  return `${valueReference(moveId, box.id)}/borrowed-${n + 1}`
}

/** A move taken from another playbook, and the move and box it was taken with. */
export type BorrowedMove = { move: Entry; via: Entry; slot: number }

/** The moves taken from other playbooks, through the playbook's borrowing moves that are ticked. */
export function borrowedMoves(playbook: Entry | undefined, values: Record<string, BlockValue>, entryOf: EntryOf): BorrowedMove[] {
  if (!playbook) return []
  return listedEntryIds(playbook).flatMap((id) => {
    const via = entryOf(id)
    const box = boxOf(via)
    if (!via || !box?.borrows) return []
    const ticked = timesTicked(values[valueReference(via.id, box.id)], box.startsChecked)
    return Array.from({ length: ticked }, (_, slot) => {
      const picked = values[borrowReference(via.id, box, slot)]
      const move = typeof picked === 'string' ? entryOf(picked) : undefined
      return move ? [{ move, via, slot }] : []
    }).flat()
  })
}

/**
 * Whether a move is taken: its box ticked (a borrowed move's box is ticked when it is picked). Printed
 * ticked (a starting move) counts only for the character's own playbook, not for the Fox's starting
 * moves on a Heavy.
 */
export function isTaken(entry: Entry | undefined, values: Record<string, BlockValue>, playbook: Entry): boolean {
  const box = boxOf(entry)
  if (!entry || !box) return false
  const printed = !!box.startsChecked && listedEntryIds(playbook).includes(entry.id)
  return timesTicked(values[valueReference(entry.id, box.id)], printed) > 0
}

/**
 * Whether the character "otherwise qualifies" for a move: its level, the moves it requires, its stat,
 * all marks of another move. Being of that playbook is the one requirement waived.
 */
export function qualifies(rule: CheckboxRule | undefined, playbook: Entry, values: Record<string, BlockValue>, entryOf: EntryOf): boolean {
  if (!rule) return true
  const { level } = keyNumbers(playbook, values)
  if (rule.minimumLevel !== undefined && level < rule.minimumLevel) return false
  if (rule.requires?.some((id) => !isTaken(entryOf(id), values, playbook))) return false
  if (rule.requiresOneOf && !rule.requiresOneOf.some((id) => isTaken(entryOf(id), values, playbook))) return false
  if (rule.requiresStat && statOf(playbook, values, rule.requiresStat.stat) < rule.requiresStat.minimum) return false
  if (rule.requiresAllMarks) {
    const other = entryOf(rule.requiresAllMarks)
    const box = boxOf(other)
    if (!other || !box || timesTicked(values[valueReference(other.id, box.id)], box.startsChecked) < (box.timesTakeable ?? 1)) return false
  }
  return true
}

function statOf(playbook: Entry, values: Record<string, BlockValue>, stat: StatKey): number {
  const stats = playbook.blocks.find((b): b is StatsBlock => b.type === 'stats')
  const value = stats ? values[statReference(valueReference(playbook.id, stats.id), stat)] : undefined
  return typeof value === 'number' ? value : -Infinity
}

/** The moves a borrowing box offers, by playbook (book order), for the character's playbook. */
export function borrowableMoves(
  box: CheckboxBlock,
  playbook: Entry,
  playbooks: Entry[],
  values: Record<string, BlockValue>,
  entryOf: EntryOf,
): { playbook: Entry; moves: Entry[] }[] {
  const rules = box.borrows
  if (!rules) return []
  const from = playbooks.filter((p) => p.id !== playbook.id && (rules.anyOther || rules.playbookIds?.includes(p.id)))
  return from
    .map((other) => ({
      playbook: other,
      moves: listedEntryIds(other)
        .map(entryOf)
        .filter((move): move is Entry => !!move && move.kind === 'move')
        .filter((move) => !rules.excluded.some((name) => move.id.endsWith(`/${name}`)))
        .filter((move) => !isTaken(move, values, playbook) && qualifies(boxOf(move)?.rule, playbook, values, entryOf)),
    }))
    .filter((group) => group.moves.length)
}

/**
 * The values to set when a move is picked for a box (or `undefined` to clear it): the pick itself,
 * the picked move's box ticked, and the move picked before unticked.
 */
export function pickBorrowed(via: Entry, box: CheckboxBlock, slot: number, moveId: string | undefined, values: Record<string, BlockValue>, entryOf: EntryOf): [string, BlockValue | undefined][] {
  const reference = borrowReference(via.id, box, slot)
  const changes: [string, BlockValue | undefined][] = []
  const before = values[reference]
  const old = typeof before === 'string' ? entryOf(before) : undefined
  const oldBox = boxOf(old)
  if (old && oldBox) changes.push([valueReference(old.id, oldBox.id), undefined])
  changes.push([reference, moveId])
  const move = moveId ? entryOf(moveId) : undefined
  const moveBox = boxOf(move)
  if (move && moveBox) changes.push([valueReference(move.id, moveBox.id), moveBox.timesTakeable && moveBox.timesTakeable > 1 ? 1 : true])
  return changes
}

/** Unticking boxes of a borrowing move: what to clear for the boxes no longer ticked (from `ticked` on). */
export function dropBorrowed(via: Entry, box: CheckboxBlock, ticked: number, values: Record<string, BlockValue>, entryOf: EntryOf): [string, BlockValue | undefined][] {
  if (!box.borrows) return []
  return Array.from({ length: (box.timesTakeable ?? 1) - ticked }, (_, i) => ticked + i).flatMap((slot) =>
    values[borrowReference(via.id, box, slot)] === undefined ? [] : pickBorrowed(via, box, slot, undefined, values, entryOf),
  )
}
