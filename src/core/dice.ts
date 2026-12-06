// The dice rules (DICE.md, decided 2026-12-05/06; Book I pp. 52, 230):
//   - a stat roll is 2d6 + the stat: 10+ strong hit, 7–9 weak hit, 6- miss;
//   - advantage: roll an extra die and drop the lowest; disadvantage: drop the highest; both cancel;
//   - a marked debility gives its two stats disadvantage; the "Next roll" switch adds one more edge;
//   - a damage roll with advantage/disadvantage rolls the main die twice and keeps the higher/lower,
//     then adds any bonus dice (+1d4, +1d6) and flat bonus.
// Pure functions: the random source is passed in, so tests can fix the dice.
import type { LocalizedText } from './model'

/** A number in [0, 1), like Math.random. */
export type Random = () => number

/** -1 disadvantage, 0 normal, +1 advantage. */
export type Edge = -1 | 0 | 1

export type Band = 'strong' | 'weak' | 'miss'

/** Fair dice from the browser's crypto source where there is one. */
export const fairRandom: Random = () => {
  const c = globalThis.crypto
  if (c?.getRandomValues) {
    const buffer = new Uint32Array(1)
    c.getRandomValues(buffer)
    return buffer[0] / 2 ** 32
  }
  return Math.random()
}

export function rollDie(sides: number, random: Random): number {
  return Math.min(sides, Math.floor(random() * sides) + 1)
}

/** The result band of a 2d6 total. */
export function bandOf(total: number): Band {
  if (total >= 10) return 'strong'
  if (total >= 7) return 'weak'
  return 'miss'
}

/**
 * The edge a roll gets from a debility (disadvantage) and the "Next roll" switch: they add up, so
 * debility + advantage cancel out (`cancelled` says so, for the result to explain).
 */
export function combineEdge(debility: boolean, next: Edge): { edge: Edge; cancelled: boolean } {
  const sum = (debility ? -1 : 0) + next
  return { edge: Math.max(-1, Math.min(1, sum)) as Edge, cancelled: debility && next === 1 }
}

export type StatRoll = {
  kind: 'stat'
  /** What was rolled: "STR". */
  stat: string
  modifier: number
  /** Every die rolled (3 with an edge). */
  dice: number[]
  /** The index of the die dropped, with an edge. */
  dropped?: number
  total: number
  band: Band
  edge: Edge
  /** Debility and advantage cancelled out. */
  cancelled: boolean
  /** A marked debility counted. */
  debility: boolean
  /** Rolled from a move (step 3.3): which roll of which entry, for the band's text. */
  move?: { entryId: string; rollId: string }
}

/** 2d6 + stat, with the edge: 3d6, dropping the lowest (advantage) or highest (disadvantage). */
export function rollStat(stat: string, modifier: number, debility: boolean, next: Edge, random: Random): StatRoll {
  const { edge, cancelled } = combineEdge(debility, next)
  const dice = Array.from({ length: edge === 0 ? 2 : 3 }, () => rollDie(6, random))
  const dropped = edge === 0 ? undefined : pickIndex(dice, edge === 1 ? 'lowest' : 'highest')
  const kept = dice.filter((_, i) => i !== dropped)
  const total = kept[0] + kept[1] + modifier
  return { kind: 'stat', stat, modifier, dice, dropped, total, band: bandOf(total), edge, cancelled, debility }
}

function pickIndex(dice: number[], which: 'lowest' | 'highest'): number {
  let at = 0
  dice.forEach((value, i) => {
    if (which === 'lowest' ? value < dice[at] : value > dice[at]) at = i
  })
  return at
}

/** "d10", "d6+2", "2d4", "b[2d8]+1": the main die (sides, count) and a flat bonus. */
export function parseDamage(text: string): { count: number; sides: number; bonus: number } | undefined {
  const m = /(\d*)d(\d+)\s*([+-]\s*\d+)?/i.exec(text)
  if (!m) return undefined
  return { count: m[1] ? Number(m[1]) : 1, sides: Number(m[2]), bonus: m[3] ? Number(m[3].replace(/\s/g, '')) : 0 }
}

export type DamageRoll = {
  kind: 'damage'
  /** The die as printed: "d10". */
  die: string
  /** The main die rolled: one value, or two with an edge (one of them dropped). */
  main: number[]
  dropped?: number
  /** Bonus dice added after (+1d4, +1d6). */
  extra: { sides: number; value: number }[]
  /** The flat bonus: printed with the die ("d6+2") plus any added ("+1 damage"). */
  bonus: number
  /** Where the bonuses came from ("Payback", "Sword"), for the result and the history. */
  sources?: LocalizedText[]
  /** The weapon the attack was made with, and its piercing (armor it ignores). */
  weapon?: LocalizedText
  piercing?: number
  total: number
  edge: Edge
}

/** The damage die, with the edge on the main die only, then the bonus dice and the flat bonus. */
export function rollDamage(die: string, next: Edge, extraSides: number[], random: Random, flat = 0): DamageRoll | undefined {
  const parsed = parseDamage(die)
  if (!parsed) return undefined
  const once = () => Array.from({ length: parsed.count }, () => rollDie(parsed.sides, random)).reduce((a, b) => a + b, 0)
  const main = next === 0 ? [once()] : [once(), once()]
  const dropped = next === 0 ? undefined : pickIndex(main, next === 1 ? 'lowest' : 'highest')
  const extra = extraSides.map((sides) => ({ sides, value: rollDie(sides, random) }))
  const kept = main.find((_, i) => i !== dropped) ?? main[0]
  const bonus = parsed.bonus + flat
  const total = Math.max(0, kept + extra.reduce((sum, e) => sum + e.value, 0) + bonus)
  return { kind: 'damage', die, main, dropped, extra, bonus, total, edge: next }
}

export type RollResult = (StatRoll | DamageRoll) & { at: string }

/** Keeps a history to its newest `limit` rolls, newest first. */
export function addToHistory(history: RollResult[], roll: RollResult, limit = 50): RollResult[] {
  return [roll, ...history].slice(0, limit)
}
