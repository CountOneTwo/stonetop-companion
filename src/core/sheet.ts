// Rules for reading a character's values off the book blocks (docs/CHARACTER_SHEET.md, INTERFACE.md A2).
// Where each value is stored, what a block shows before anything is ticked, and which tab a block belongs on.
// No interface code here, so every rule can be tested on its own.
import type { Block, BlockValue, CheckboxBlock, ChoiceBlock, Entry, LocalizedText, StatKey, TrackBlock } from './model'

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
  // A pick of an option the content no longer has (Initiates of Danu's joined options, split again on
  // 2026-12-08) is left out, so it doesn't count as a pick and hide the options.
  if (Array.isArray(value)) return value.filter((id) => choice.options.some((option) => option.id === id))
  return choice.options.filter((option) => option.startsChecked).map((option) => option.id)
}

/**
 * Ticks or unticks one option. A "pick 1" choice behaves like a radio button: picking another
 * replaces the first. Larger picks never block a tick: going over is a warning later (RULE_CHECKS.md).
 */
export function toggleOption(picked: string[], optionId: string, choice: ChoiceBlock, count = choice.pick): string[] {
  if (picked.includes(optionId)) return picked.filter((id) => id !== optionId)
  if (count === 1) return [optionId]
  return [...picked, optionId]
}

/** Where the number settled on for a "pick 2–3" choice is stored. */
export function pickCountReference(reference: string): string {
  return `${reference}:count`
}

/**
 * The numbers a "pick 2–3" choice lets the player settle on, so the other options fold away after
 * that many (decided 2026-12-06). None for a fixed count, or for lines to write on ("up to 8").
 */
export function pickCounts(choice: ChoiceBlock): number[] {
  if (choice.minimumPick === undefined) return []
  if (choice.options.length && choice.options.every((option) => option.blank && option.label.en.trim() === '___')) return []
  const from = Math.max(choice.minimumPick, 1)
  return from < choice.pick ? Array.from({ length: choice.pick - from + 1 }, (_, i) => from + i) : []
}

/**
 * The choice with the picks a move adds (Magnificent Specimen: +2 companion traits each time taken).
 * Unchanged if it has none or the move isn't taken.
 */
export function withExtraPicks(choice: ChoiceBlock, values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined): ChoiceBlock {
  if (!choice.extraPicks) return choice
  const move = entryOf(choice.extraPicks.moveId)
  const box = move?.blocks.find((b): b is CheckboxBlock => b.type === 'checkbox')
  if (!move || !box) return choice
  const times = timesTicked(values[valueReference(move.id, box.id)], box.startsChecked)
  return times > 0 ? { ...choice, pick: choice.pick + choice.extraPicks.each * times } : choice
}

/** The number of picks after which the other options fold away: the one settled on, or else the most. */
export function pickCount(value: BlockValue | undefined, choice: ChoiceBlock): number {
  return typeof value === 'number' && pickCounts(choice).includes(value) ? value : choice.pick
}

/**
 * Options short enough to stand side by side, as the book prints them ("dark hair · bald · braids"):
 * every option of the choice is a few words with nothing under it (decided 2026-12-06). A list of
 * nothing but lines to write on (the Inventory's possessions) keeps one line each.
 */
export function hasShortOptions(choice: ChoiceBlock): boolean {
  if (choice.options.every((option) => option.blank && option.label.en.trim() === '___')) return false
  return choice.options.every((option) => !option.details?.length && option.label.en.replace(/<[^>]+>/g, '').length <= 28)
}

/** A track's number before it was ever changed: HP starts full, level starts at 1, everything else at 0. */
export function trackStartValue(track: TrackBlock): number {
  if (track.id === 'level') return 1
  // A follower's HP too ("afon/hp", a copy's "followers[0]/hp"): full to start with.
  if ((track.id === 'hp' || track.id.endsWith('/hp')) && track.style === 'number' && track.maximum) return track.maximum
  return 0
}

/**
 * The box a row of marks is drawn with, as the book prints it (GEAR.md 2): ○ for uses, ammo and
 * hours (marking them off changes no load), □ for small items, ◇ for everything else (load, marks).
 */
export function trackShape(track: TrackBlock): 'diamond' | 'circle' | 'square' {
  if (track.shape) return track.shape
  // Loyalty too: the follower sheets print it ○○○ (Book I pp. 143–147).
  if (/^(uses|ammo|hours|loyalty)$/i.test(track.label.en)) return 'circle'
  if (track.id === 'undefined-small') return 'square'
  return 'diamond'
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

/**
 * An insert's Sheet-tab blocks, split by follower where the insert has a box to pick each one (the
 * Initiates of Danu: "Enfys, the acolyte", then Enfys's HP and Loyalty): only the picked followers,
 * each under its name (decided 2026-12-06). Blocks that belong to no follower come first, unnamed.
 * An insert without such boxes is one unnamed part.
 */
export function sheetParts(insert: Entry, blocks: Block[], values: Record<string, BlockValue>): { name?: LocalizedText; blocks: Block[] }[] {
  const boxes = insert.blocks.filter((b): b is CheckboxBlock => b.type === 'checkbox' && b.id.endsWith('/picked'))
  if (!boxes.length) return [{ blocks }]
  const prefixes = boxes.map((box) => box.id.slice(0, -'picked'.length))
  const shared = blocks.filter((b) => !prefixes.some((p) => b.id.startsWith(p)))
  const picked = boxes
    .filter((box) => timesTicked(values[valueReference(insert.id, box.id)], box.startsChecked) > 0)
    .map((box) => {
      const prefix = box.id.slice(0, -'picked'.length)
      return { name: box.label, blocks: blocks.filter((b) => b.id.startsWith(prefix)) }
    })
  return [...(shared.length ? [{ blocks: shared }] : []), ...picked]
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

/**
 * A character's key numbers for its card on the start screen, read from its playbook's blocks.
 * `hpMaximum`: the max HP with the moves that change it (core/moveEffects.ts `maxHp`), from the printed one.
 */
export function keyNumbers(playbook: Entry | undefined, values: Record<string, BlockValue>, hpMaximum?: (printed: number) => number): { level: number; hp?: number; maximumHp?: number } {
  const track = (id: string) => {
    const block = playbook?.blocks.find((b): b is TrackBlock => b.type === 'track' && b.id === id)
    return block && id === 'hp' && hpMaximum && block.maximum !== undefined ? { ...block, maximum: hpMaximum(block.maximum) } : block
  }
  const read = (id: string) => {
    const block = track(id)
    if (!block || !playbook) return undefined
    const value = trackValue(values[valueReference(playbook.id, block.id)], block)
    return block.maximum !== undefined && id === 'hp' ? Math.min(value, block.maximum) : value
  }
  return { level: read('level') ?? 1, hp: read('hp'), maximumHp: track('hp')?.maximum }
}

/**
 * Boxes that together are one "pick 2–3" (the Initiates of Danu: a box per follower, "you chose 2 or 3",
 * decided 2026-12-06): the same as a choice, once as many are marked as the player settled on, the
 * followers not marked fold away. Per group: how many are marked, the count settled on (stored at
 * `entry#group:count`), the numbers to settle on, and the id prefixes of the followers that fold away.
 */
export type PickGroup = { id: string; reference: string; picked: number; count: number; counts: number[]; minimumPick?: number; pick: number; folded: string[] }
export function pickGroups(blocks: Block[], entryId: string, values: Record<string, BlockValue>, readonly = false): Map<string, PickGroup> {
  const groups = new Map<string, PickGroup>()
  const boxes = blocks.filter((b): b is CheckboxBlock & { pickGroup: NonNullable<CheckboxBlock['pickGroup']> } => b.type === 'checkbox' && !!b.pickGroup)
  for (const box of boxes) {
    const { id, pick, minimumPick } = box.pickGroup
    const reference = pickCountReference(valueReference(entryId, id))
    const asChoice = { type: 'choice', id, label: box.label, pick, minimumPick, options: [] } as ChoiceBlock
    const group = groups.get(id) ?? { id, reference, picked: 0, count: pickCount(values[reference], asChoice), counts: pickCounts(asChoice), minimumPick, pick, folded: [] }
    groups.set(id, group)
    if (timesTicked(values[valueReference(entryId, box.id)], box.startsChecked) > 0) group.picked++
  }
  for (const group of groups.values()) {
    if (readonly || group.picked < group.count) continue
    group.folded = boxes
      .filter((box) => box.pickGroup.id === group.id && timesTicked(values[valueReference(entryId, box.id)], box.startsChecked) === 0)
      .map((box) => box.id.replace(/[^/]+$/, ''))
  }
  return groups
}

/** Whether a block belongs to a follower folded away by `pickGroups` ("afon/hp", "heading/afon"). */
export function isFolded(block: Block, groups: Map<string, PickGroup>): boolean {
  return [...groups.values()].some((group) => group.folded.some((prefix) => block.id.startsWith(prefix) || block.id === `heading/${prefix.slice(0, -1)}`))
}
