// Opponents in a fight (step 6.4, GM_SCREEN.md 4, decided 2026-12-06, the user): on the GM screen's
// overview, below the players, as cards of the same kind: name, HP (− / +), armor, attacks with
// damage and tags (a tap rolls the damage), a note, and the monster's full text to unfold. Added
// from Book II's monsters (several at once: "Phantom rider 1, 2, 3", each with its own HP), as a quick
// opponent of your own (name, HP, armor, damage die), or from the finder. Defeated ones (0 HP) go
// below the ones still standing. Kept with the campaign; the monster entry itself never changes.
import { newId } from './ids'
import type { DamageRoll, Entry, LocalizedText, StatsBlock } from './model'

export type Opponent = {
  id: string
  /** The monster it is (none for a quick opponent of your own). */
  entryId?: string
  name: LocalizedText
  /** "Phantom rider 2": its number when there are several of the same monster. */
  number?: number
  hp: number
  maximumHp?: number
  armor: number
  damage: DamageRoll[]
  note: string
}

/** A plain copy (the entry may be a Svelte state proxy, which structuredClone and the database refuse). */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const statsOf = (entry: Entry) => entry.blocks.find((b): b is StatsBlock => b.type === 'stats')

/** One opponent of a monster, with the HP, armor and attacks the book gives it. */
export function opponentOf(entry: Entry, number?: number): Opponent {
  const stats = statsOf(entry)
  const damage = stats?.damage?.length ? stats.damage : stats?.damageDie ? [{ dice: stats.damageDie, tags: [] }] : []
  return {
    id: newId(),
    entryId: entry.id,
    name: plain(entry.name),
    ...(number ? { number } : {}),
    hp: stats?.baseHp ?? 0,
    ...(stats?.baseHp !== undefined ? { maximumHp: stats.baseHp } : {}),
    armor: stats?.armor ?? 0,
    damage: plain(damage),
    note: '',
  }
}

/**
 * Adds `count` of a monster. When there are several of it (with those already in the fight), each
 * gets a number; the first one already there becomes "1".
 */
export function addOpponents(fight: Opponent[], entry: Entry, count: number): Opponent[] {
  const same = fight.filter((o) => o.entryId === entry.id)
  const numbered = same.length + count > 1
  const highest = Math.max(0, ...same.map((o) => o.number ?? 1))
  const before = numbered ? fight.map((o) => (o.entryId === entry.id && !o.number ? { ...o, number: 1 } : o)) : fight
  const start = same.length ? highest + 1 : 1
  const added = Array.from({ length: count }, (_, i) => opponentOf(entry, numbered ? start + i : undefined))
  return [...before, ...added]
}

/** A quick opponent of your own: "Bandit", 6 HP, armor 1, d6. */
export function quickOpponent(name: string, hp: number, armor: number, die: string): Opponent {
  return { id: newId(), name: { en: name }, hp, maximumHp: hp, armor, damage: die.trim() ? [{ dice: die.trim(), tags: [] }] : [], note: '' }
}

/** Standing first, defeated (0 HP) below, each in the order added. */
export const inOrder = (fight: Opponent[]): Opponent[] => [...fight.filter((o) => o.hp > 0), ...fight.filter((o) => o.hp <= 0)]

/** An attack's dice as rolled: "d8+2". */
export const attackDice = (attack: DamageRoll): string => `${attack.dice}${attack.bonus ? (attack.bonus > 0 ? `+${attack.bonus}` : attack.bonus) : ''}`

/** Changes one opponent. */
export const changeOpponent = (fight: Opponent[], id: string, change: Partial<Omit<Opponent, 'id'>>): Opponent[] => fight.map((o) => (o.id === id ? { ...o, ...change } : o))
