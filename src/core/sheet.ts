// Rules for reading a character's values off the book blocks (docs/CHARACTER_SHEET.md, INTERFACE.md A2).
// Where each value is stored, what a block shows before anything is ticked, and which tab a block belongs on.
// No interface code here, so every rule can be tested on its own.
import type { Block, BlockValue, ChoiceBlock, Entry, StatKey, TrackBlock } from './model'

/** The stats in their three pairs, each pair with its debility (INTERFACE.md A3). */
export const statPairs: [StatKey, StatKey][] = [
  ['STR', 'DEX'],
  ['INT', 'WIS'],
  ['CON', 'CHA'],
]

/**
 * Where a block's value is stored: "entryId#blockId". Blocks inside a repeated copy (e.g. the third
 * follower) carry the copy in a prefix: "insert/followers#followers[2]/name".
 */
export function valueReference(entryId: string, blockId: string, prefix = ''): string {
  return `${entryId}#${prefix}${blockId}`
}

/** Where the text written on a blank line is stored: the box's reference, plus the option for a choice. */
export function blankTextReference(reference: string, optionId?: string): string {
  return optionId ? `${reference}/${optionId}:text` : `${reference}:text`
}

/** Where one stat's score is stored, e.g. "playbook/the-heavy#stats/STR". */
export function statReference(reference: string, stat: StatKey): string {
  return `${reference}/${stat}`
}

/**
 * The scores still free to give an empty stat: the playbook's scores to assign ("+2, +1, +1, +0, +0, -1")
 * minus the ones already given, each used once. With none left (or none printed), any score -3..+3.
 */
export function scoresLeft(toAssign: number[] | undefined, given: (number | undefined)[]): number[] {
  const left = [...(toAssign ?? [])]
  for (const score of given) {
    const at = score === undefined ? -1 : left.indexOf(score)
    if (at >= 0) left.splice(at, 1)
  }
  const distinct = [...new Set(left)].sort((a, b) => b - a)
  return distinct.length ? distinct : [3, 2, 1, 0, -1, -2, -3]
}

/** Where a debility tick is stored, e.g. "playbook/the-heavy#stats/weakened". */
export function debilityReference(reference: string, debilityId: string): string {
  return `${reference}/${debilityId}`
}

/** The prefix for the blocks of one repeated copy (counted from 0). */
export function repeatCopyPrefix(repeatId: string, copy: number, outerPrefix = ''): string {
  return `${outerPrefix}${repeatId}[${copy}]/`
}

/** How often a checkbox is ticked: 0 when never touched, unless the book prints it ticked. */
export function timesTicked(value: BlockValue | undefined, startsChecked = false): number {
  if (typeof value === 'number') return value
  if (typeof value === 'boolean') return value ? 1 : 0
  return startsChecked ? 1 : 0
}

/** The picked option ids of a choice: what's stored, or else what the book prints ticked. */
export function pickedOptions(value: BlockValue | undefined, choice: ChoiceBlock): string[] {
  if (Array.isArray(value)) return value
  return choice.options.filter((option) => option.startsChecked).map((option) => option.id)
}

/**
 * Ticks or unticks one option. A "pick 1" choice behaves like a radio button: picking another
 * replaces the first. Larger picks never block a tick: going over is a warning later (RULE_CHECKS.md).
 */
export function toggleOption(picked: string[], optionId: string, choice: ChoiceBlock): string[] {
  if (picked.includes(optionId)) return picked.filter((id) => id !== optionId)
  if (choice.pick === 1) return [optionId]
  return [...picked, optionId]
}

/** A track's number before it was ever changed: HP starts full, level starts at 1, everything else at 0. */
export function trackStartValue(track: TrackBlock): number {
  if (track.id === 'level') return 1
  if (track.id === 'hp' && track.style === 'number' && track.maximum) return track.maximum
  return 0
}

/** A track's current number. */
export function trackValue(value: BlockValue | undefined, track: TrackBlock): number {
  return typeof value === 'number' ? value : trackStartValue(track)
}

/** Keeps a track's number in its range: never below 0, never above its maximum when it has one. */
export function clampTrack(value: number, track: TrackBlock): number {
  const atLeastZero = Math.max(0, value)
  return track.maximum !== undefined ? Math.min(atLeastZero, track.maximum) : atLeastZero
}

/** XP needed to level up: 6 + twice the current level (Level Up move, CHARACTER_SHEET.md 1). */
export function xpNeeded(level: number): number {
  return 6 + 2 * level
}

/** Block types that hold rule data only: the book text already says it, so the book form doesn't draw them. */
const ruleDataTypes = new Set<Block['type']>(['trigger', 'roll', 'results', 'hold', 'starting-moves'])

/** Whether a block is drawn in the book form of an entry. */
export function isDrawnInBookForm(block: Block): boolean {
  return !ruleDataTypes.has(block.type)
}

/**
 * A label reduced for comparing: no markup, no "(choose 1)", "Choose 1." or "Pick 1 on each line"
 * (the count over the options says that), no trailing dots, colon or comma.
 */
function bare(text: string): string {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\b(choose|pick)\b.*$/i, '')
    .replace(/[\s.…:,]+$/u, '')
    .trim()
    .toLowerCase()
}

/**
 * The choices in a list of blocks whose own label is drawn above their options in book form: the
 * question or lead-in the book prints over them ("What do the folk of Stonetop leave as offerings?",
 * "rites of..."). Left out where it adds nothing: the heading over it says the same, or the choice
 * just before has the same label (one label for a run of lines), or it repeats the name of the
 * option it belongs to (`owner`: "Weapons of war" under the special possession of that name).
 * Decided 2026-12-06.
 */
export function choiceLabelsDrawn(blocks: Block[], owner = ''): Set<string> {
  const drawn = new Set<string>()
  let heading = bare(owner)
  let labelBefore = ''
  for (const block of blocks) {
    if (block.type === 'text' && block.style === 'heading') heading = bare(block.text.en)
    if (block.type !== 'choice') {
      labelBefore = ''
      continue
    }
    const label = bare(block.label.en)
    if (label && label !== heading && label !== labelBefore) drawn.add(block.id)
    labelBefore = label
  }
  return drawn
}

/** The tab a block of a playbook or insert shows up on, besides the Playbook tab (INTERFACE.md A2, A2b). */
export type SheetPlace = 'sheet' | 'moves' | 'gear' | 'story' | 'none'

/** Decides where a block appears in the aspect tabs. */
export function placeOf(block: Block): SheetPlace {
  switch (block.type) {
    case 'stats':
    case 'track':
      return 'sheet'
    case 'entry-list':
      return 'moves'
    case 'choice':
      return block.addsToInventory ? 'gear' : 'story'
    case 'item':
      return 'gear'
    case 'fill-in':
    case 'repeat':
      return 'story'
    default:
      return 'none'
  }
}

/** The blocks of an entry that belong on one tab, in book order. */
export function blocksFor(entry: Entry, place: SheetPlace): Block[] {
  return entry.blocks.filter((block) => placeOf(block) === place)
}

/** The ids of the moves an entry lists (a playbook's or insert's moves). */
export function listedEntryIds(entry: Entry): string[] {
  return entry.blocks.flatMap((block) => (block.type === 'entry-list' ? block.entryIds : []))
}

/** A character's key numbers for its card on the start screen, read from its playbook's blocks. */
export function keyNumbers(playbook: Entry | undefined, values: Record<string, BlockValue>): { level: number; hp?: number; maximumHp?: number } {
  const track = (id: string) => playbook?.blocks.find((block): block is TrackBlock => block.type === 'track' && block.id === id)
  const read = (id: string) => {
    const block = track(id)
    return block && playbook ? trackValue(values[valueReference(playbook.id, block.id)], block) : undefined
  }
  return { level: read('level') ?? 1, hp: read('hp'), maximumHp: track('hp')?.maximum }
}
