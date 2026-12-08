// The building pieces every entry is made of (docs/DATA_MODEL.md 2).
// The app knows how to show and use each block type; an entry is just a list of blocks.
// Texts from the books may contain <b> and <i> markup, nothing else.
import type { LocalizedText } from './text'

/** The six stats, by their short names. */
export type StatKey = 'STR' | 'DEX' | 'INT' | 'WIS' | 'CON' | 'CHA'

/** What every block has: an id unique within its entry, and whether the GM hid it. */
type BlockBase = {
  id: string
  /** Hidden by the GM, e.g. an arcanum's secret (DATA_MODEL.md 7). */
  hidden?: boolean
  /** Not printed in the book: added by the app (e.g. the Inventory insert on every character). */
  appExtra?: boolean
}

/** How a piece of text is shown. */
export type TextStyle =
  | 'heading'
  | 'paragraph'
  /** One point of a list. */
  | 'bullet'
  /** A question from a list (e.g. Seek Insight). */
  | 'question'
  /** A numbered step (e.g. the introductions). */
  | 'step'
  /** "(Requires …)" in front of a move. */
  | 'requirement'
  /** An explanation the app adds where the book leaves something unsaid (not printed in the book). */
  | 'hint'

/** Text as printed in the book. Text blocks are what the full view of an entry shows. */
export type TextBlock = BlockBase & {
  type: 'text'
  style: TextStyle
  text: LocalizedText
  /** The number of a step. */
  number?: number
}

/** The "When you …" part of a move, for the compact view. */
export type TriggerBlock = BlockBase & {
  type: 'trigger'
  text: LocalizedText
}

/** A steading's stats, rolled by homefront moves ("roll +Fortunes"). */
export type SteadingStat = 'Fortunes' | 'Prosperity' | 'Population' | 'Defenses'

/** A roll: 2d6 plus one of these stats (or plus nothing, if allowed), or plus a steading stat. */
export type RollBlock = BlockBase & {
  type: 'roll'
  stats: StatKey[]
  allowNoStat?: boolean
  /** Rolled with the steading's stat instead (e.g. Muster: +Fortunes). */
  steadingStat?: SteadingStat
  /**
   * Rolled with a move's own track instead (9.2, decided 2026-12-08): its marks (the Thrall's Dark Succor:
   * "roll +Favor"), or the number spent from it, which is then taken off (Red Wrath: "spend 1-3 Favor and
   * roll +Favor spent"). The track is `blockId` in the entry `entryId`.
   */
  trackStat?: { label: LocalizedText; entryId: string; blockId: string; spend?: { min: number; max: number } }
}

/** The outcomes of a roll, as rule data for the dice. Any band the move doesn't mention is missing. */
export type ResultsBlock = BlockBase & {
  type: 'results'
  strongHit?: LocalizedText
  weakHit?: LocalizedText
  miss?: LocalizedText
  /** "Either way" (on any hit). */
  eitherWay?: LocalizedText
  /** A list the bands refer to ("pick 1 from the list below", Seek Insight's questions). */
  list?: LocalizedText[]
}

/** Rule data a checkbox can carry, checked as warnings (RULE_CHECKS.md). */
export type CheckboxRule = {
  /** Ids of entries (e.g. moves) that must be ticked first. */
  requires?: string[]
  /** Lowest character level allowed. */
  minimumLevel?: number
  /** Only for this playbook (matters when another playbook borrows the move). */
  requiresPlaybook?: string
  /** A stat must be at least this high. */
  requiresStat?: { stat: StatKey; minimum: number }
  /** At least one of these entries must be ticked ("Wild Speech or Spirit Tongue"). */
  requiresOneOf?: string[]
  /** Every box of that entry must be ticked ("all 6 marks in Potential for Greatness"). */
  requiresAllMarks?: string
  /** Taking this move replaces that one (e.g. a level 6+ move that "replaces Bulwark"). */
  replaces?: string
}

/** One box that can be ticked, e.g. a playbook move. */
export type CheckboxBlock = BlockBase & {
  type: 'checkbox'
  label: LocalizedText
  /** Printed already ticked in the book (e.g. starting moves). */
  startsChecked?: boolean
  rule?: CheckboxRule
  /** How often it can be taken, if more than once (e.g. Improved Stat: 3). */
  timesTakeable?: number
  /** The label has a blank (written ___) the player fills in, e.g. "(at level ___)". */
  blank?: boolean
  /** One of several boxes that together are a "pick 2–3" (the Initiates of Danu): see `pickGroups`. */
  pickGroup?: { id: string; pick: number; minimumPick?: number }
  /**
   * Taking this move lets you take a move from another playbook, one per box ticked (Seasoned Warrior:
   * the Fox, Marshal, Ranger or Seeker; Versatile: any other), never the moves named in `excluded`
   * ("improved-stat"): see core/borrowedMoves.ts.
   */
  borrows?: { playbookIds?: string[]; anyOther?: boolean; excluded: string[] }
}

/** One option of a choice block. */
export type ChoiceOption = {
  id: string
  label: LocalizedText
  /** Printed already ticked in the book (e.g. the Missionary's two fellow Judges). */
  startsChecked?: boolean
  /** How much load (inventory space) the item takes: the ◇ printed in front of it (GEAR.md). */
  load?: number
  /** The label has a blank (written ___) the player fills in, e.g. "running for your life from ___". */
  blank?: boolean
  /**
   * Other options this one ticks too, as "<choice id>/<option id>"; only those inside an option the
   * character has picked count, and they come on top of that choice's pick. When they are blanks,
   * `writes` is written into them. Beast of Legend's "+4 HP and +1 armor" ticks the write-in trait
   * of the companion's type and writes "+4 HP, +1 armor" there.
   */
  alsoTicks?: { options: string[]; writes?: LocalizedText }
  /** What comes with the option: its text, and maybe its own move or a nested choice. */
  details?: Block[]
}

/** "Pick N from this list". */
export type ChoiceBlock = BlockBase & {
  type: 'choice'
  label: LocalizedText
  /** How many to pick at most. */
  pick: number
  /** How many to pick at least, if not the same as pick (e.g. "pick 1 or 2", "up to 3"). */
  minimumPick?: number
  options: ChoiceOption[]
  /**
   * Picked options are items that go into the character's inventory, with their load (a playbook's
   * special possessions, GEAR.md 1). Also holds for the choices nested inside its options.
   */
  addsToInventory?: boolean
  /**
   * More picks for each time the character took a move: the Ranger's Magnificent Specimen gives the
   * companion "2 additional options of your choice" each time (decided 2026-12-06).
   */
  extraPicks?: { moveId: string; each: number }
  /** What followers carry, not the character: counts toward their load, not the character's (the Crew's inventory). */
  followersOwn?: boolean
}

/** A number or a row of boxes: HP, XP, uses, a move's own marks. */
export type TrackBlock = BlockBase & {
  type: 'track'
  label: LocalizedText
  style: 'number' | 'boxes'
  /**
   * The shape of its boxes when the book's differs from the usual (◇ is load's shape): the arcana print
   * their marks, charges and holds as ○ (Book II, Appendices C and D; decided 2026-12-06, the user).
   */
  shape?: 'circle'
  maximum?: number
  /**
   * The boxes follow the steading's Prosperity ticked on the Inventory: (base + Prosperity) × times
   * ("Supplies (4+Prosperity uses)"; the Crew's: per crew member, 6 of them). `maximum` is what the
   * book prints, used while no Prosperity is ticked.
   */
  prosperityUses?: { base: number; times?: number }
  /**
   * The boxes that can be used grow with the level: base + 1 for each even level reached (the
   * Blessed's sacred pouch: 3 Stock, +1 at levels 2, 4, 6, …; decided 2026-12-06).
   */
  evenLevelUses?: { base: number }
}

/** A free text field: name, look, notes. */
export type FillInBlock = BlockBase & {
  type: 'fill-in'
  label: LocalizedText
  multiline?: boolean
}

/** A debility and the stats it gives disadvantage to (DICE.md 2). */
export type Debility = {
  id: string
  label: LocalizedText
  stats: StatKey[]
}

/** A stat block: a playbook's stat setup, or a monster's numbers. */
/** One way a monster deals damage: "bite or maul d12+5 (close, hand, 1 piercing)", "fiery touch d8 w/disadvantage (hand)". */
export type DamageRoll = {
  /** What it attacks with, as printed ("bite or maul"); missing if only the dice are printed. */
  label?: LocalizedText
  /** The dice, e.g. "d8" or "2d6". */
  dice: string
  bonus?: number
  advantage?: 'advantage' | 'disadvantage'
  /** The damage's tags as printed (hand, close, forceful, …), without the piercing. */
  tags: string[]
  piercing?: number
}

export type StatsBlock = BlockBase & {
  type: 'stats'
  /** The values a player assigns (e.g. +2, +1, +1, 0, 0, -1). */
  valuesToAssign?: number[]
  damageDie?: string
  baseHp?: number
  armor?: number
  /** A monster's ways of dealing damage, read from its Damage line (CONTENT.md 5). */
  damage?: DamageRoll[]
  debilities?: Debility[]
}

/** Something a move lets you hold and spend later, e.g. Readiness (MOVES.md 4). */
export type HoldBlock = BlockBase & {
  type: 'hold'
  name: LocalizedText
  /** How much hold each result gives. */
  gain: { strongHit: number; weakHit: number; miss?: number }
  /** A variant of the gain, as text (e.g. "or 4 if you bear a shield"). */
  gainNote?: LocalizedText
  spendOptions: LocalizedText[]
  lostWhen?: LocalizedText
}

/** A list of other entries, e.g. the moves of a playbook. */
export type EntryListBlock = BlockBase & {
  type: 'entry-list'
  label: LocalizedText
  entryIds: string[]
  /**
   * Headings within the list, each drawn before the entry named: the Inventory groups its items by
   * kind with space between, A–Z within a group where it makes sense (decided 2026-12-06).
   */
  groups?: { label: LocalizedText; firstEntryId: string }[]
}

/**
 * A set of blocks the player fills in as many times as they like, e.g. the Fox's tall tales:
 * each tale is its own copy of the blocks (DATA_MODEL.md 2).
 */
export type RepeatBlock = BlockBase & {
  type: 'repeat'
  label: LocalizedText
  /** What one copy is called, e.g. "Tall tale". */
  itemLabel: LocalizedText
  blocks: Block[]
}

/** Moves a background gives: fixed ones, and "either X or Y (your choice)" groups. */
export type BackgroundMoves = {
  moves: string[]
  oneOf?: string[][]
}

/**
 * Which moves a new character starts with ("You start with Ambush OR Skill at Arms; Danger Sense
 * OR Perceptive; and 1 of your choice."). Move ids; used by character creation and rule checks.
 */
export type StartingMovesBlock = BlockBase & {
  type: 'starting-moves'
  /** Moves every character of this playbook starts with. */
  moves: string[]
  /** Pick 1 move from each group. */
  oneOf?: string[][]
  /** The moves each background gives, by the background option's id. */
  fromBackground?: Record<string, BackgroundMoves>
  /** How many of the background's moves count: a number ("1 from your Background") or 'all' ("any moves from your Background"). */
  backgroundCount?: number | 'all'
  /** How many more moves of the player's own choice. */
  ofChoice: number
}

/** What an item is (GEAR.md): its load and what is printed after its name. Uses are a track next to it. */
export type ItemBlock = BlockBase & {
  type: 'item'
  /** The ◇ printed in front of it; 0 for none. */
  load: number
  /** Tags and notes as printed, e.g. "(<i>hand</i>, <i>thrown</i>, <i>x</i> piercing)". */
  details?: LocalizedText
  /** A small item: fits in a pocket, no load; you mark 4+Prosperity of them when you Outfit. */
  small?: boolean
}

/** Any block. */
export type Block =
  | TextBlock
  | TriggerBlock
  | RollBlock
  | ResultsBlock
  | CheckboxBlock
  | ChoiceBlock
  | TrackBlock
  | FillInBlock
  | StatsBlock
  | HoldBlock
  | EntryListBlock
  | RepeatBlock
  | StartingMovesBlock
  | ItemBlock

export type BlockType = Block['type']
