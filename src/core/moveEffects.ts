// Moves and arcana that change a number on the character (asked by the user, 2026-12-09: "moves
// that raise max HP have no effect when taken"). Taking the move (ticking its box) changes the
// derived number; unticking takes the change away again. Each number explains itself: the base,
// then every move that changes it ("Max HP 24 = 20 + Carved Out of Wood +4").
// Read from Book I/II (2nd printing). Hand-written here, since the book says it in prose:
//   - max HP: Carved Out of Wood (+4) and Cut from Granite (+2) of the Heavy; Potential for Greatness
//     (+4, one of its boxes) of the Would-be Hero; the Thrall's five changes (−2 each); the
//     consequences of the Hungering Maw of Hlad (−4) and the Redwood Effigy (+4); The Flesh Is Like
//     Clay's unholy resilience (+2); the Twisted Spear's last task (−1d4+1, the roll asked when ticked);
//   - armor: Cut from Granite (+1, "stacks with other sources"); the consequences of the Hec'tumel
//     Codex, the Redwood Effigy and the Staff of the Lidless Orb (+1 each);
//   - damage die: Potential for Greatness ("increase your damage die to a d8");
//   - load: the Ranger's Pack Horse (light up to 4 ◇, normal up to 7, heavy up to 10);
//   - track sizes: Big Magic (+2 max Stock each time taken), Greater Conduit (max Conduit 3, else 1).
// Effects that hold only sometimes ("when you are touching the earth, you have 2 armor") are not
// added; they are shown as a hint next to the number (`situationalEffects`).
// Stat changes (Improved Stat, Potential for Greatness's +1, the Bittersweet Elixir's −1) go onto the
// score itself when ticked: see statRaise.ts. Follower numbers (Veteran Crew, Beast of Legend): insertHints.ts.
import { textIn, type BlockValue, type Character, type CheckboxBlock, type Entry, type LanguageCode, type LocalizedText, type TrackBlock } from './model'
import { timesTicked, valueReference } from './sheet'

type Values = Record<string, BlockValue>
type EntryOf = (id: string) => Entry | undefined

export type MoveEffect = {
  /** The move or arcanum. */
  entry: string
  /** The box that must be ticked; else the entry's first box (the move taken). */
  box?: string
  /** Counted once for each time the box is ticked (a move taken twice). */
  perTime?: boolean
  maxHp?: number
  armor?: number
  /** The damage die becomes this (if bigger than the playbook's). */
  damageDie?: string
  /** The most ◇ for a light, a normal and a heavy load. */
  load?: [number, number, number]
  /** More boxes on a track that grows with the level (the sacred pouch's Stock). */
  stock?: number
  /** A track of the same entry with fewer boxes unless this is ticked (Conduit: 1, or 3 with Greater Conduit). */
  track?: { entry: string; block: string; without: number }
  /**
   * Max HP lowered by a roll made once when the box is ticked (the Twisted Spear's 1d4+1, decided
   * 2026-12-09, the user): ticking asks what the roll came to, kept at `entry#box:rolled`.
   */
  maxHpRolled?: { dice: string; min: number; max: number }
}

/** Where the roll a box asked for is kept (`maxHpRolled`). */
export const rolledReference = (boxReference: string) => `${boxReference}:rolled`

const thrall = ['child-of-the-deeps', 'quicksilver-dreams', 'red-wrath', 'shadows-cold-embrace', 'speak-truth-whisper-secrets']

/** Every effect, in the order the breakdowns list them. */
export const moveEffects: MoveEffect[] = [
  { entry: 'move/the-heavy/carved-out-of-wood', maxHp: 4 },
  { entry: 'move/the-heavy/cut-from-granite', maxHp: 2, armor: 1 },
  { entry: 'move/the-would-be-hero/potential-for-greatness', box: 'box-5', maxHp: 4 },
  { entry: 'move/the-would-be-hero/potential-for-greatness', box: 'box-6', damageDie: 'd8' },
  ...thrall.map((id) => ({ entry: `move/thrall/${id}`, maxHp: -2 })),
  { entry: 'arcanum/hungering-maw-of-hlad', box: 'consequence-4', maxHp: -4 },
  { entry: 'arcanum/redwood-effigy', box: 'consequence-2', maxHp: 4, armor: 1 },
  { entry: 'arcanum/the-flesh-is-like-clay', box: 'box-gain-unholy-resilience-increas', maxHp: 2 },
  { entry: 'arcanum/hectumel-codex', box: 'consequence-2', armor: 1 },
  { entry: 'arcanum/staff-of-the-lidless-orb', box: 'consequence-3', armor: 1 },
  { entry: 'move/the-ranger/pack-horse', load: [4, 7, 10] },
  { entry: 'move/the-blessed/big-magic', perTime: true, stock: 2 },
  { entry: 'arcanum/twisted-spear', box: 'task-5', maxHpRolled: { dice: '1d4+1', min: 2, max: 5 } },
  { entry: 'move/redwood-effigy/greater-conduit', track: { entry: 'arcanum/redwood-effigy', block: 'conduit', without: 1 } },
]

export type SituationalEffect = { entry: string; box?: string; on: 'armor' | 'maxHp'; text: LocalizedText }

/** Effects that hold only sometimes: shown next to the number, never added to it. */
export const situationalEffects: SituationalEffect[] = [
  { entry: 'move/the-blessed/barkskin', on: 'armor', text: { en: '2 armor while you touch the earth', de: '2 Rüstung, solange du die Erde berührst' } },
  { entry: 'move/the-lightbearer/a-candle-against-the-dark', on: 'armor', text: { en: '2 armor while you wield a holy light and are otherwise unarmed', de: '2 Rüstung, solange du ein heiliges Licht führst und sonst unbewaffnet bist' } },
  { entry: 'move/the-would-be-hero/undaunted', on: 'armor', text: { en: '+1 armor when outnumbered or facing a bigger foe', de: '+1 Rüstung, wenn du in der Unterzahl bist oder einem größeren Gegner gegenüberstehst' } },
  { entry: 'arcanum/the-flesh-is-like-clay', box: 'box-gain-unholy-resilience-increas', on: 'armor', text: { en: '+1 armor against anything but bronze', de: '+1 Rüstung gegen alles außer Bronze' } },
]

/** What the character holds, for the rules here: its values, and the arcana it carries (unknown: all count). */
export type Holder = { values: Values; entryOf: EntryOf; heldArcana?: string[] }

/** A saved character as a holder: its values and the arcana in its inventory. */
export const holderOf = (character: Pick<Character, 'values' | 'inventory'>, entryOf: EntryOf, values: Values = character.values): Holder => ({
  values,
  entryOf,
  heldArcana: character.inventory.map((item) => item.entryId),
})

/** A move that changes a number, as listed in a breakdown. */
export type EffectSource = { key: string; name: LocalizedText; amount: number }

const firstBox = (entry: Entry) => entry.blocks.find((b): b is CheckboxBlock => b.type === 'checkbox')

/** How often the effect's box is ticked on this character (0: not in effect). */
function timesInEffect(effect: { entry: string; box?: string; perTime?: boolean }, holder: Holder): { entry: Entry; times: number } | undefined {
  const entry = holder.entryOf(effect.entry)
  if (!entry) return undefined
  if (entry.kind === 'arcanum' && holder.heldArcana && !holder.heldArcana.includes(entry.id)) return undefined
  const box = effect.box ? entry.blocks.find((b): b is CheckboxBlock => b.type === 'checkbox' && b.id === effect.box) : firstBox(entry)
  if (!box) return undefined
  // A box printed ticked (a Thrall's starting move) counts only once the player ticked it: nothing is
  // taken just by being printed in the book.
  const times = timesTicked(holder.values[valueReference(entry.id, box.id)])
  if (!times) return undefined
  return { entry, times: effect.perTime ? times : 1 }
}

/** The effects in force, each with its entry and how often it counts. */
function inForce(holder: Holder): { effect: MoveEffect; entry: Entry; times: number }[] {
  return moveEffects.flatMap((effect) => {
    const found = timesInEffect(effect, holder)
    return found ? [{ effect, ...found }] : []
  })
}

const sourcesOf = (holder: Holder, amount: (e: MoveEffect) => number | undefined): EffectSource[] =>
  inForce(holder)
    .filter(({ effect }) => amount(effect))
    .map(({ effect, entry, times }) => ({ key: `${effect.entry}#${effect.box ?? ''}`, name: entry.name, amount: amount(effect)! * times }))

/** A number with what makes it up: the base (printed or set by hand) and the moves that change it. */
export type Breakdown = { value: number; base: number; sources: EffectSource[]; hints: LocalizedText[] }

const hintsOn = (on: SituationalEffect['on'], holder: Holder): LocalizedText[] =>
  situationalEffects.filter((s) => s.on === on && timesInEffect(s, holder)).map((s) => s.text)

/** The roll a box asked for, if it is one that asks (`maxHpRolled`): its dice and range. */
export function rolledEffectFor(entryId: string, boxId: string): MoveEffect['maxHpRolled'] {
  return moveEffects.find((e) => e.entry === entryId && e.box === boxId)?.maxHpRolled
}

/** The rolls entered for ticked boxes, as max HP sources (−the roll). */
function rolledSources(holder: Holder): EffectSource[] {
  return inForce(holder).flatMap(({ effect, entry }) => {
    if (!effect.maxHpRolled || !effect.box) return []
    const rolled = holder.values[rolledReference(valueReference(entry.id, effect.box))]
    return typeof rolled === 'number' ? [{ key: `${effect.entry}#${effect.box}`, name: entry.name, amount: -rolled }] : []
  })
}

/** Max HP: the playbook's base HP plus the moves that change it (never below 1). */
export function maxHp(base: number, holder: Holder): Breakdown {
  const sources = [...sourcesOf(holder, (e) => e.maxHp), ...rolledSources(holder)]
  return { value: Math.max(1, base + sources.reduce((sum, s) => sum + s.amount, 0)), base, sources, hints: hintsOn('maxHp', holder) }
}

/** Armor: what is set by hand (armor worn, a shield) plus the moves that add to it. */
export function armor(setByHand: number, holder: Holder): Breakdown {
  const sources = sourcesOf(holder, (e) => e.armor)
  return { value: setByHand + sources.reduce((sum, s) => sum + s.amount, 0), base: setByHand, sources, hints: hintsOn('armor', holder) }
}

/** The armor added by moves alone (the part of the Armor tile not set by hand). */
export const armorFromMoves = (holder: Holder): number => armor(0, holder).value

const sides = (die: string) => Number(/d(\d+)/.exec(die)?.[1] ?? 0)

/** The damage die: the playbook's, or a bigger one a move gives, with the move named. */
export function damageDie(base: string, holder: Holder): { die: string; base: string; source?: LocalizedText } {
  let die = base
  let source: LocalizedText | undefined
  for (const { effect, entry } of inForce(holder)) {
    if (effect.damageDie && sides(effect.damageDie) > sides(die)) {
      die = effect.damageDie
      source = entry.name
    }
  }
  return { die, base, ...(source ? { source } : {}) }
}

/** The book's load limits (Inventory insert, Book I p. 142): light up to 3 ◇, normal up to 6, heavy up to 9. */
export const bookLoadLimits: [number, number, number] = [3, 6, 9]

/** The load limits, with the move that changes them (Pack Horse). */
export function loadLimits(holder: Holder): { limits: [number, number, number]; source?: LocalizedText } {
  const found = inForce(holder).find(({ effect }) => effect.load)
  return found ? { limits: found.effect.load!, source: found.entry.name } : { limits: bookLoadLimits }
}

/**
 * A track's maximum with the moves that change it: Stock that grows with the level gets Big Magic's
 * +2 per time taken; Conduit has 1 box until Greater Conduit is taken. `printed` is the maximum before.
 */
export function trackMaximumWithMoves(entryId: string, track: TrackBlock, printed: number | undefined, holder: Holder, level = 1): number | undefined {
  if (track.evenLevelUses) {
    const extra = stockFromMoves(holder)
    return extra ? Math.min(track.maximum ?? Infinity, track.evenLevelUses.base + Math.floor(level / 2) + extra) : printed
  }
  const limited = moveEffects.find((e) => e.track?.entry === entryId && e.track.block === track.id)
  if (limited && !timesInEffect(limited, holder)) return Math.min(printed ?? Infinity, limited.track!.without)
  return printed
}

/** The Stock that moves add to the sacred pouch (Big Magic: +2 each time taken). */
export const stockFromMoves = (holder: Holder): number => sourcesOf(holder, (e) => e.stock).reduce((sum, s) => sum + s.amount, 0)

/** "+4", "−2": an amount in a breakdown. */
export const signedAmount = (n: number): string => (n >= 0 ? `+${n}` : `−${-n}`)

/** One line for a breakdown: "20 + Carved Out of Wood 4 − Red Wrath 2" (names in `lang`); `baseLabel` after the base. */
export function breakdownLine(b: Breakdown, lang: LanguageCode, baseLabel = ''): string {
  const base = baseLabel ? `${b.base} (${baseLabel})` : String(b.base)
  return [base, ...b.sources.map((s) => `${s.amount >= 0 ? '+' : '−'} ${textIn(s.name, lang)} ${Math.abs(s.amount)}`)].join(' ')
}
