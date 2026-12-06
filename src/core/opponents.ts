// Opponents in a fight (step 6.4, GM_SCREEN.md 4, decided 2026-12-06, the user): on the GM screen's
// overview, below the players, as cards of the same kind: name, HP (− / +), armor, attacks with
// damage and tags (a tap rolls the damage), a note, and the monster's full text to unfold. Added
// from Book II's monsters (several at once: "Phantom rider 1, 2, 3", each with its own HP), as a quick
// opponent of your own (name, HP, armor, damage die), or from the finder. Defeated ones (0 HP) go
// below the ones still standing. Kept with the campaign; the monster entry itself never changes.
// Set up and copied (GM_SCREEN.md 4a, decided 2026-12-06, the user): the card shows the instinct and
// the moves (a move with its own damage is an attack); a monster with pick-or-roll tables (the Bhoka)
// is set up when added or later, the picks changing its numbers; ⧉ copies one with its setup.
import { newId } from './ids'
import type { DamageRoll, Entry, LocalizedText, StatsBlock } from './model'
import { linesText, optionText, tablesOf, withoutRoll, type OptionEffect } from './monsterOptions'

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
  /** Its instinct(s), always shown on the card. */
  instinct?: LocalizedText[]
  /** Its moves (one line each), the ones with their own damage being attacks instead. */
  moves?: LocalizedText[]
  /** Special qualities and the traits picked ("Wings (can fly)"). */
  traits?: LocalizedText[]
  /** What was picked from the monster's tables, by table id. */
  picks?: Record<string, string[]>
}

/** A plain copy (the entry may be a Svelte state proxy, which structuredClone and the database refuse). */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const statsOf = (entry: Entry) => entry.blocks.find((b): b is StatsBlock => b.type === 'stats')
const textOf = (entry: Entry, id: string) => {
  const block = entry.blocks.find((b) => b.id === id)
  return block && 'text' in block ? (block.text as LocalizedText) : undefined
}
const mapText = (text: LocalizedText, change: (s: string) => string): LocalizedText => (text.de ? { en: change(text.en), de: change(text.de) } : { en: change(text.en) })
/** "<b>Instinct</b> to protect …" → "to protect …"; "<b>Special qualities</b> …" → "…". */
const withoutLabel = (text: LocalizedText) => mapText(text, (s) => s.replace(/^\s*<b>[^<]*<\/b>\s*[:,]?\s*/, '').trim())
const plainText = (s: string) => s.replace(/<[^>]+>/g, '')

const attackPattern = /(\d*d\d+)(?:\s*([+-])\s*(\d+))?\s*(?:damage|Schaden)(?:\s*(?:w\/|with|mit)\s*(advantage|disadvantage|Vorteil|Nachteil))?(?:\s*\(([^)]*)\)|,\s*([^)]*)\))?/
/**
 * The attack a line of text deals, if any: "Fling lightning, 1d10+3 damage (far, forceful, loud, reload)"
 * or "Smother a prone foe … (d8+1 damage, near, grabby)". Tags are read from the English text; the
 * label (the words before the dice) in both languages.
 */
export function attackIn(text: LocalizedText): DamageRoll | undefined {
  const en = plainText(text.en)
  const m = attackPattern.exec(en)
  if (!m) return undefined
  const roll: DamageRoll = { dice: m[1], tags: [] }
  if (m[3]) roll.bonus = Number(m[3]) * (m[2] === '-' ? -1 : 1)
  if (m[4]) roll.advantage = m[4] as DamageRoll['advantage']
  for (const tag of (m[5] ?? m[6] ?? '').split(',').map((t) => t.trim()).filter(Boolean)) {
    const piercing = /^(\d+) piercing$/.exec(tag)
    if (piercing) roll.piercing = Number(piercing[1])
    else roll.tags.push(tag)
  }
  const lead = (s: string) => {
    const at = plainText(s).search(/\(?\d*d\d+/)
    return withoutRoll({ en: plainText(s).slice(0, at < 0 ? undefined : at) }).en.replace(/[\s,;:(]+$/, '').trim()
  }
  const label = { en: lead(text.en), ...(text.de ? { de: lead(text.de) } : {}) }
  if (label.en) roll.label = label
  return roll
}

const dieSizes = ['d4', 'd6', 'd8', 'd10', 'd12']
const stepDie = (dice: string, step: number) => {
  const m = /^(\d*)(d\d+)$/.exec(dice)
  if (!m) return dice
  const at = dieSizes.indexOf(m[2])
  return at < 0 ? dice : `${m[1]}${dieSizes[Math.max(0, Math.min(dieSizes.length - 1, at + step))]}`
}

/** Book moves that only point elsewhere ("See below", "1-4 additional moves (next page)"). */
const pointer = /^\s*(see below|1-4 additional moves)/i

/** One opponent of a monster, with the HP, armor, attacks, instinct and moves the book gives it, and the picks applied. */
export function opponentOf(entry: Entry, number?: number, picks: Record<string, string[]> = {}): Opponent {
  const stats = statsOf(entry)
  let hp = stats?.baseHp
  let armor = stats?.armor ?? 0
  let base: DamageRoll[] = plain(stats?.damage?.length ? stats.damage : stats?.damageDie ? [{ dice: stats.damageDie, tags: [] }] : [])
  const extra: DamageRoll[] = []
  let instinct = entry.blocks.filter((b) => /^instinct(-\d+)?$/.test(b.id)).map((b) => withoutLabel(textOf(entry, b.id)!))
  const moves: LocalizedText[] = []
  const traits: LocalizedText[] = []
  const quality = textOf(entry, 'special-qualities')
  if (quality) traits.push(withoutLabel(quality))
  const addMove = (text: LocalizedText) => {
    const attack = attackIn(text)
    if (attack) extra.push(attack)
    else moves.push(text)
  }
  for (const block of entry.blocks) {
    if (!block.id.startsWith('move/')) continue
    const text = textOf(entry, block.id)
    if (text && !pointer.test(plainText(text.en))) addMove(plain(text))
  }

  const effects: OptionEffect[] = []
  const picked: LocalizedText[] = []
  for (const table of tablesOf(entry)) {
    for (const option of table.options.filter((o) => picks[table.id]?.includes(o.id))) {
      const text = plain(optionText(entry, option))
      if (option.as === 'instinct') picked.push(withoutLabel(text))
      else if (option.as === 'move') addMove(text)
      else if (!option.effect?.attack) traits.push(text)
      for (const id of option.moves ?? []) addMove(plain(withoutRoll(linesText(entry, [id]))))
      const attack = option.effect?.attack
      if (attack === true) {
        const read = attackIn(text)
        if (read) extra.push(read)
      } else if (attack) extra.push({ ...plain(attack), label: text })
      if (option.effect) effects.push(option.effect)
    }
  }
  if (picked.length) instinct = picked

  for (const effect of effects) {
    if (effect.setHp !== undefined) hp = effect.setHp
    if (effect.setArmor !== undefined) armor = effect.setArmor
    if (effect.setDie) base = base.length ? base.map((a) => ({ ...a, dice: effect.setDie! })) : [{ dice: effect.setDie, tags: [] }]
  }
  for (const effect of effects) {
    if (effect.hp) hp = (hp ?? 0) + effect.hp
    if (effect.armor) armor += effect.armor
    base = base.map((a) => {
      const next = { ...a, tags: [...a.tags] }
      if (effect.dieStep) next.dice = stepDie(next.dice, effect.dieStep)
      if (effect.damage) next.bonus = (next.bonus ?? 0) + effect.damage
      for (const tag of effect.tags ?? []) if (!next.tags.includes(tag)) next.tags.push(tag)
      if (effect.piercing !== undefined) next.piercing = effect.piercing
      if (effect.advantage) next.advantage = 'advantage'
      return next
    })
  }

  return {
    id: newId(),
    entryId: entry.id,
    name: plain(entry.name),
    ...(number ? { number } : {}),
    hp: hp ?? 0,
    ...(hp !== undefined ? { maximumHp: hp } : {}),
    armor,
    damage: [...base, ...extra],
    note: '',
    ...(instinct.length ? { instinct } : {}),
    ...(moves.length ? { moves } : {}),
    ...(traits.length ? { traits } : {}),
    ...(Object.keys(picks).length ? { picks: plain(picks) } : {}),
  }
}

/**
 * Adds `count` of a monster (with what was picked for them). When there are several of it (with those
 * already in the fight), each gets a number; the first one already there becomes "1".
 */
export function addOpponents(fight: Opponent[], entry: Entry, count: number, picks: Record<string, string[]> = {}): Opponent[] {
  const same = fight.filter((o) => o.entryId === entry.id)
  const numbered = same.length + count > 1
  const highest = Math.max(0, ...same.map((o) => o.number ?? 1))
  const before = numbered ? fight.map((o) => (o.entryId === entry.id && !o.number ? { ...o, number: 1 } : o)) : fight
  const start = same.length ? highest + 1 : 1
  const added = Array.from({ length: count }, (_, i) => opponentOf(entry, numbered ? start + i : undefined, picks))
  return [...before, ...added]
}

/** Same monster, or same name for your own. */
const sameKind = (a: Opponent, b: Opponent) => (a.entryId || b.entryId ? a.entryId === b.entryId : a.name.en === b.name.en)

/** ⧉ A copy of one, with its setup, at full HP, numbered after the others of its kind, right after it. */
export function copyOpponent(fight: Opponent[], id: string): Opponent[] {
  const original = fight.find((o) => o.id === id)
  if (!original) return fight
  const same = fight.filter((o) => sameKind(o, original))
  const highest = Math.max(1, ...same.map((o) => o.number ?? 1))
  const copy: Opponent = { ...plain(original), id: newId(), number: highest + 1, hp: original.maximumHp ?? original.hp, note: '' }
  const numbered = fight.map((o) => (sameKind(o, original) && !o.number ? { ...o, number: 1 } : o))
  const at = numbered.findIndex((o) => o.id === id)
  return [...numbered.slice(0, at + 1), copy, ...numbered.slice(at + 1)]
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

/**
 * A new setup for one opponent (the ⚙ panel): its numbers, attacks, moves as set there; its HP keeps
 * the damage taken (a full one stays full at a new maximum).
 */
export function withSetup(opponent: Opponent, setup: Opponent): Opponent {
  const taken = (opponent.maximumHp ?? opponent.hp) - opponent.hp
  const maximumHp = setup.maximumHp
  const hp = maximumHp === undefined ? setup.hp : Math.max(0, maximumHp - Math.max(0, taken))
  return { ...setup, id: opponent.id, number: opponent.number, note: opponent.note, hp }
}
