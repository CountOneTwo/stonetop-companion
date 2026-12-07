// Hint cards on an insert (step 8.2, decided 2026-12-07): a move that changes an insert (the Marshal's
// Veteran Crew and Heroes to the Last on the Crew; the Ranger's Magnificent Specimen and Beast of
// Legend on the Animal Companion) puts a card on the insert saying what to do. A hint shows for each
// ticked option box of the move, or for each time the move is taken. Do it applies what the app can
// (more picks in a list, +HP each, a bigger damage die, a box ticked); a tick marks it done by hand.
// Applied hints count only while their move (or option box) stays ticked; untick it and the change goes.
// The hints are data (src/content/insertHints.json).
import type { BlockValue, CheckboxBlock, Entry, LocalizedText } from './model'
import { timesTicked, valueReference } from './sheet'
import type { ValueChange } from './creation'
import data from '../content/insertHints.json'

/** Every hint of the data file. */
export const allInsertHints = data.hints as InsertHint[]

type EntryOf = (id: string) => Entry | undefined
type Values = Record<string, BlockValue>

export type HintApply = {
  /** More picks in a list of the insert. */
  picks?: { block: string; add: number }
  /** + max HP each. */
  hp?: number
  /** The damage die becomes this (if bigger). */
  damageDie?: string
  /** The damage die goes up this many sizes, up to `maxDie`. */
  damageStep?: number
  maxDie?: string
  /** A box of the insert to tick. */
  tick?: string
}

export type InsertHint = {
  id: string
  move: string
  /** The move's option box this hint is for; else `perTime`: one hint for each time the move is taken. */
  box?: string
  perTime?: boolean
  insert: string
  text: LocalizedText
  apply?: HintApply
  doIt?: LocalizedText
}

/** A hint as it stands on a character: its value key, and whether it is open, done by hand or applied. */
export type HintState = { hint: InsertHint; key: string; state: 'open' | 'done' | 'applied' }

/** Where a hint's state is kept among the character's values (one per time taken for `perTime`). */
export const hintReference = (hint: InsertHint, n = 0) => (hint.perTime ? `hint/${hint.id}/${n + 1}` : `hint/${hint.id}`)

const firstBox = (entry: Entry | undefined) => entry?.blocks.find((b): b is CheckboxBlock => b.type === 'checkbox')

/** The hints for `insertId` that the character's ticked moves bring, in the data's order. */
export function insertHints(hints: InsertHint[], insertId: string, values: Values, entryOf: EntryOf): HintState[] {
  const out: HintState[] = []
  for (const hint of hints.filter((h) => h.insert === insertId)) {
    const move = entryOf(hint.move)
    const taken = move ? timesTicked(values[valueReference(move.id, firstBox(move)?.id ?? 'taken')], false) : 0
    if (!taken) continue
    const keys = hint.box ? (timesTicked(values[valueReference(hint.move, hint.box)]) > 0 ? [hintReference(hint)] : []) : Array.from({ length: taken }, (_, n) => hintReference(hint, n))
    for (const key of keys) {
      const value = values[key]
      out.push({ hint, key, state: value === 'applied' ? 'applied' : value === 'done' ? 'done' : 'open' })
    }
  }
  return out
}

/** Do it: what to store (the hint marked applied, and a box ticked if it ticks one). */
export function applyHint(state: HintState): ValueChange[] {
  const changes: ValueChange[] = [[state.key, state.hint.apply ? 'applied' : 'done']]
  if (state.hint.apply?.tick) changes.push([valueReference(state.hint.insert, state.hint.apply.tick), true])
  return changes
}

/** Undo: the hint open again, and a box it ticked unticked. */
export function undoHint(state: HintState): ValueChange[] {
  const changes: ValueChange[] = [[state.key, undefined]]
  if (state.state === 'applied' && state.hint.apply?.tick) changes.push([valueReference(state.hint.insert, state.hint.apply.tick), undefined])
  return changes
}

const dice = ['d4', 'd6', 'd8', 'd10', 'd12']

/** The hints on one insert of a character (all hints of the data file). */
export const hintsOn = (insertId: string, values: Values, entryOf: EntryOf) => insertHints(allInsertHints, insertId, values, entryOf)

/** What the applied hints change on an insert: extra picks per list, + HP each, the damage die. */
export function hintEffects(states: HintState[], baseDie?: string): { picks: Record<string, number>; hp: number; die?: string } {
  const picks: Record<string, number> = {}
  let hp = 0
  let die = baseDie
  const applied = states.filter((s) => s.state === 'applied').map((s) => s.hint.apply!)
  for (const apply of applied) {
    if (apply.picks) picks[apply.picks.block] = (picks[apply.picks.block] ?? 0) + apply.picks.add
    hp += apply.hp ?? 0
    if (apply.damageDie && dice.indexOf(apply.damageDie) > dice.indexOf(die ?? 'd4')) die = apply.damageDie
  }
  // Size steps after the set dice: Veteran Crew's d8, then Heroes to the Last one size up (max d10).
  for (const apply of applied) {
    if (!apply.damageStep || !die) continue
    const max = dice.indexOf(apply.maxDie ?? 'd12')
    die = dice[Math.min(dice.indexOf(die) + apply.damageStep, max)] ?? die
  }
  return { picks, hp, die }
}
