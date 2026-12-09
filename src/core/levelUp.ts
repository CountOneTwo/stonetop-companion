// Levelling up (step 4.3; the Level Up homefront move, Book I; RULE_CHECKS.md 2). When you have a
// quiet stretch at home and XP ≥ 6 + twice your level: subtract that from XP, level +1, choose a new
// move from your playbook or an insert you've unlocked; on even levels the extras (decided 2026-12-06,
// the user: offered in the dialog): the Lightbearer learns 1 new Invocation, the Blessed's pouch holds
// +1 Stock (see `evenLevelExtras`); review Instinct and Appearance. Checked as a warning: no more of the playbook's moves than its starting moves plus one
// per level after the first; fewer moves taken in all (playbook and level-picked insert moves) is a
// quiet note, "1 move left to pick" (step 8.1, decided 2026-12-07).
import type { BlockValue, CheckboxBlock, Entry, StartingMovesBlock, TrackBlock } from './model'
import { stockFromMoves } from './moveEffects'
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
  // Invocations are learned at even levels, not as the level's new move (`evenLevelExtras`).
  const ownTimes = (insert: Entry) => evenLevelInserts.has(insert.id)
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
    inserts: inserts.filter((insert) => !ownTimes(insert)).map((insert) => ({ insert, moves: open(listedEntryIds(insert)) })).filter((group) => group.moves.length),
  }
}

/** Inserts whose moves come at even levels instead (Invocations: "Each time you reach an even-numbered level, learn 1 new Invocation"). */
const evenLevelInserts = new Set(['insert/invocations'])

/**
 * What an even level brings besides the new move: the Invocations not learned yet (pick 1), and the
 * Stock the Blessed's sacred pouch now holds (3, +1 per even level). Nothing on an odd level.
 */
export function evenLevelExtras(playbook: Entry, inserts: Entry[], values: Values, entryOf: EntryOf, level: number): { invocations?: Entry[]; stock?: number; seekerStock?: number } {
  if (level % 2 !== 0) return {}
  const out: { invocations?: Entry[]; stock?: number; seekerStock?: number } = {}
  const invocations = inserts.find((insert) => insert.id === 'insert/invocations')
  if (invocations) {
    out.invocations = listedEntryIds(invocations)
      .map(entryOf)
      .filter((move): move is Entry => {
        const box = boxOf(move)
        return !!move && !!box && timesTicked(values[valueReference(move.id, box.id)], box.startsChecked) === 0
      })
  }
  const base = /"evenLevelUses":\{"base":(\d+)\}/.exec(JSON.stringify(playbook.blocks))
  // Big Magic adds 2 each time taken (moveEffects.ts).
  const bigMagic = stockFromMoves({ values, entryOf })
  if (base) out.stock = Number(base[1]) + Math.floor(level / 2) + bigMagic
  // The Seeker's pouch from Initiate of the Secret Arts, "as per the Blessed" (82 f, decided 2026-12-08): the same
  // 3, +1 per even level; it has no boxes on the sheet, so the dialog says the number.
  const secretArts = boxOf(entryOf(secretArtsId))
  if (!base && secretArts && timesTicked(values[valueReference(secretArtsId, secretArts.id)], false) > 0) out.seekerStock = 3 + Math.floor(level / 2) + bigMagic
  return out
}

const secretArtsId = 'move/the-seeker/initiate-of-the-secret-arts'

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

/**
 * Inserts whose moves aren't the level's new move: Invocations come at even levels; the Ghost's, the
 * Revenant's and the Thrall's consequences come when a move tells you to (Book I p. 148–153).
 */
const notLevelPicked = new Set(['insert/invocations', 'insert/ghost', 'insert/revenant', 'insert/thrall'])

/**
 * How many moves are still to pick at this level: the level allows the starting moves plus one per
 * level after the first; taken count the playbook's moves and the moves of inserts that are picked as
 * a level's move (the Animal Companion's), not the moves printed ticked or everyone's follower moves.
 * Arcana moves never count: they come with the arcanum, not with Level Up (97 c, decided 2026-12-08).
 * 0 when all are picked or more are taken (that is `moveCountWarnings`).
 */
export function movesLeft(playbook: Entry, inserts: Entry[], values: Values, entryOf: EntryOf, everyones: Set<string> = new Set()): number {
  const { taken, allowed } = playbookMoveCount(playbook, values, entryOf)
  if (allowed === undefined) return 0
  const fromInserts = inserts
    .filter((insert) => !notLevelPicked.has(insert.id))
    .flatMap(listedEntryIds)
    .reduce((sum, id) => {
      const move = entryOf(id)
      const box = boxOf(move)
      if (!move || move.kind !== 'move' || !box || box.startsChecked || everyones.has(move.name.en)) return sum
      return sum + timesTicked(values[valueReference(id, box.id)], false)
    }, 0)
  return Math.max(0, allowed - taken - fromInserts)
}

/** Whether a move was taken (for the dialog: which moves were taken since it opened). */
export function takenMoves(ids: string[], values: Values, playbook: Entry, entryOf: EntryOf): string[] {
  return ids.filter((id) => isTaken(entryOf(id), values, playbook))
}
