// The building pieces every entry is made of (docs/DATA_MODEL.md 2).
// The app knows how to show and use each block type; an entry is just a list of blocks.
import type { LocalizedText } from './text'

/** The six stats, by their short names. */
export type StatKey = 'STR' | 'DEX' | 'INT' | 'WIS' | 'CON' | 'CHA'

/** What every block has: an id unique within its entry, and whether the GM hid it. */
type BlockBase = {
  id: string
  /** Hidden by the GM, e.g. an arcanum's secret (DATA_MODEL.md 6). */
  hidden?: boolean
}

/** A heading or paragraph of plain text. */
export type TextBlock = BlockBase & {
  type: 'text'
  style: 'heading' | 'paragraph'
  text: LocalizedText
}

/** The "When you …" part of a move. */
export type TriggerBlock = BlockBase & {
  type: 'trigger'
  text: LocalizedText
}

/** A roll: 2d6 plus one of these stats (or plus nothing, if allowed). */
export type RollBlock = BlockBase & {
  type: 'roll'
  stats: StatKey[]
  allowNoStat?: boolean
}

/** The outcomes of a roll: 10+, 7–9 and (if the move says so) 6-. */
export type ResultsBlock = BlockBase & {
  type: 'results'
  strongHit: LocalizedText
  weakHit: LocalizedText
  miss?: LocalizedText
}

/** Rule data a checkbox can carry, checked as warnings (RULE_CHECKS.md). */
export type CheckboxRule = {
  /** Ids of entries (e.g. moves) that must be ticked first. */
  requires?: string[]
  /** Lowest character level allowed. */
  minimumLevel?: number
}

/** One box that can be ticked, e.g. a playbook move or a background option. */
export type CheckboxBlock = BlockBase & {
  type: 'checkbox'
  label: LocalizedText
  /** Printed already ticked in the book (e.g. starting moves). */
  startsChecked?: boolean
  rule?: CheckboxRule
}

/** One option of a choice block. */
export type ChoiceOption = {
  id: string
  label: LocalizedText
}

/** "Pick N from this list". */
export type ChoiceBlock = BlockBase & {
  type: 'choice'
  label: LocalizedText
  pick: number
  options: ChoiceOption[]
}

/** A number or a row of boxes: HP, XP, uses, a move's own marks. */
export type TrackBlock = BlockBase & {
  type: 'track'
  label: LocalizedText
  style: 'number' | 'boxes'
  maximum?: number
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
export type StatsBlock = BlockBase & {
  type: 'stats'
  /** The values a player assigns (e.g. +2, +1, +1, 0, 0, -1). */
  valuesToAssign?: number[]
  damageDie?: string
  baseHp?: number
  armor?: number
  debilities?: Debility[]
}

/** Something a move lets you hold and spend later, e.g. Readiness (MOVES.md 4). */
export type HoldBlock = BlockBase & {
  type: 'hold'
  name: LocalizedText
  /** How much hold each result gives. */
  gain: { strongHit: number; weakHit: number; miss?: number }
  spendOptions: LocalizedText[]
  lostWhen?: LocalizedText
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

export type BlockType = Block['type']
