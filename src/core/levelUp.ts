// Levelling up (step 4.3; the Level Up homefront move, Book I; RULE_CHECKS.md 2). When you have a
// quiet stretch at home and XP ≥ 6 + twice your level: subtract that from XP, level +1, choose a new
// move from your playbook or an insert you've unlocked; on even levels the Blessed's Stock and the
// Lightbearer's invocations (the move's own text says so, shown in the dialog); review Instinct and
// Appearance. Checked as a warning: no more of the playbook's moves than its starting moves plus one
// per level after the first.
import type { BlockValue, CheckboxBlock, Entry, StartingMovesBlock, TrackBlock } from './model'
import { startingRules, type ValueChange } from './creation'
import { isTaken, unmetRequirements, type RuleWarning } from './ruleChecks'
import { keyNumbers, listedEntryIds, timesTicked, trackValue, valueReference, xpNeeded } from './sheet'

type EntryOf = (id: string) => Entry | undefined
type Values = Record<string, BlockValue>

const boxOf = (entry: Entry | undefined) => (entry?.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)
const trackOf = (playbook: Entry, id: string) => playbook.blocks.find((b): b is TrackBlock => b.type === 'track' && b.id === id)

/** XP now, the level, and the XP levelling up needs. */
export function levelState(playbook: Entry, values: Values): { xp: number; level: number; needed: number } {
  const xpTrack = trackOf(playbook, 'xp')
  const xp = xpTrack ? trackValue(values[valueReference(playbook.id, 'xp')], xpTrack) : 0
  const { level } = keyNumbers(playbook, values)
  return { xp, level, needed: xpNeeded(level) }
}

/** Steps 1 and 2: XP minus 6 + twice the level, level +1. Nothing when there isn't enough XP. */
export function levelUpChanges(playbook: Entry, values: Values): ValueChange[] {
  const { xp, level, needed } = levelState(playbook, values)
  if (xp < needed) return []
  return [
    [valueReference(playbook.id, 'xp'), xp - needed],
    [valueReference(playbook.id, 'level'), level + 1],
  ]
}

/**
 * Step 3: the moves that can be chosen: not taken yet, and the character qualifies (at its level now).
 * `everyones`: names of moves everyone uses (the follower moves a follower insert repeats: Order
 * Followers, Strengthen Your Bond), which aren't chosen.
 */
export function newMoveChoices(
  playbook: Entry,
  inserts: Entry[],
  values: Values,
  entryOf: EntryOf,
  everyones: Set<string> = new Set(),
): { playbook: Entry[]; inserts: { insert: Entry; moves: Entry[] }[] } {
  const open = (ids: string[]) =>
    ids
      .map(entryOf)
      .filter((move): move is Entry => {
        const box = boxOf(move)
        if (!move || move.kind !== 'move' || !box || everyones.has(move.name.en)) return false
        const times = timesTicked(values[valueReference(move.id, box.id)], box.startsChecked && listedEntryIds(playbook).includes(move.id))
        return times < (box.timesTakeable ?? 1) && unmetRequirements(box.rule, playbook, values, entryOf).length === 0
      })
  return {
    playbook: open(listedEntryIds(playbook)),
    inserts: inserts.map((insert) => ({ insert, moves: open(listedEntryIds(insert)) })).filter((group) => group.moves.length),
  }
}

/** How many of the playbook's moves are taken (a move taken 3 times counts 3), and how many the level allows. */
export function playbookMoveCount(playbook: Entry, values: Values, entryOf: EntryOf): { taken: number; allowed?: number } {
  const taken = listedEntryIds(playbook).reduce((sum, id) => {
    const box = boxOf(entryOf(id))
    return box ? sum + timesTicked(values[valueReference(id, box.id)], box.startsChecked) : sum
  }, 0)
  const start = playbook.blocks.find((b): b is StartingMovesBlock => b.type === 'starting-moves')
  if (!start) return { taken }
  const { backgroundCount, groups } = startingRules(start, playbook, values)
  const { level } = keyNumbers(playbook, values)
  return { taken, allowed: start.moves.length + backgroundCount + groups.length + start.ofChoice + (level - 1) }
}

/**
 * The warning when more of the playbook's moves are taken than the level allows. (Fewer isn't
 * warned about: a new move may come from an insert instead.)
 */
export function moveCountWarnings(playbook: Entry, values: Values, entryOf: EntryOf): RuleWarning[] {
  const { taken, allowed } = playbookMoveCount(playbook, values, entryOf)
  const { level } = keyNumbers(playbook, values)
  return allowed !== undefined && taken > allowed ? [{ key: 'rules.tooManyMoves', count: taken, maximum: allowed, level }] : []
}

/** Whether a move was taken (for the dialog: which moves were taken since it opened). */
export function takenMoves(ids: string[], values: Values, playbook: Entry, entryOf: EntryOf): string[] {
  return ids.filter((id) => isTaken(entryOf(id), values, playbook))
}
