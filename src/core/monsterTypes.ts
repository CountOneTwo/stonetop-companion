// Book II's per-type monster creation tables (step 6.5, decided 2026-12-06, the user): Creating Fae
// (p. 100), a deathless one (p. 46), a Fomoraij (p. 137) and its infected servants (p. 140), a
// corrupted being (p. 432), a Thing Below (p. 416), an archon (p. 302) and an incarnation of a great
// spirit (p. 300). Offered in monster creation's Concept step: pick a type, then pick or 🎲 roll its
// tables; a pick fills in tags, numbers, the instinct, qualities or moves where the table says so.
// The text is in content/monsterMaking.json (typed from the PDF; the archon's options point at the base
// archon's own lines, as core/monsterOptions.ts does). Creating a god (p. 184) is left out: a god is
// written up as a threat, not a monster.
import data from '../content/monsterMaking.json'
import type { Entry, LocalizedText } from './model'
import { covers, linesText, withoutRoll } from './monsterOptions'

export type Organization = 'horde' | 'group' | 'solitary'
export type Size = 'tiny' | 'small' | 'human' | 'large' | 'huge'
export type HpExtra = 'tough' | 'fated' | 'animated' | 'noVitals'
export type Range = 'hand' | 'close' | 'reach' | 'near' | 'far'
export type AttackNature = 'area' | 'weak' | 'vicious' | 'relentless' | 'grabby' | 'slice' | 'tear' | 'ignores' | 'crude'
export type AttackExtra = 'strong' | 'deft' | 'notPhysical' | 'ancient' | 'abhors'

/** What a pick (or a type itself) fills in. */
export type MakingEffect = {
  organization?: Organization
  size?: Size
  nature?: string[]
  /** Nature tags taken away (the archon as a statue is no spirit). */
  notNature?: string[]
  notable?: string[]
  hpExtras?: HpExtra[]
  /** HP added on top of the book's questions (a corrupted being's +4). */
  hp?: number
  armorBase?: number
  /** Armor added on top (an archon as a statue: 6). */
  armor?: number
  armorNote?: LocalizedText
  attackNature?: AttackNature[]
}

export type TypeBase = MakingEffect & {
  quality?: LocalizedText
  instinct?: LocalizedText
  attack?: { name?: LocalizedText; ranges?: Range[]; nature?: AttackNature[]; extras?: AttackExtra[] }
}

export type MakingOption = {
  id: string
  roll: string
  text: LocalizedText
  /** Where its text goes: the instinct, a special quality or a move; otherwise only the concept. */
  as?: 'instinct' | 'quality' | 'move'
  /** An instinct that comes with it (a Fomoraij's constraint). */
  instinct?: LocalizedText
  effect?: MakingEffect
  /** "Roll 1d10 twice": not picked itself; rolling it rolls twice more. */
  rollTwice?: true
  /** "Fragile and roll d10 again": picked, and rolls once more. */
  rollAgain?: true
}

export type MakingTable = { id: string; heading: LocalizedText; page?: number; die: number; pick: number; options: MakingOption[] }

export type MonsterType = { id: string; name: LocalizedText; page: number; hint: LocalizedText; base: TypeBase; tables: MakingTable[] }

type RawOption = { roll: string; en?: string; de?: string; lines?: string[]; as?: MakingOption['as']; instinct?: LocalizedText; effect?: MakingEffect; rollTwice?: true; rollAgain?: true }
type RawTable = { id: string; shared?: string; heading?: LocalizedText; lines?: string; page?: number; die?: number; pick?: number; options?: RawOption[] }
type RawType = { id: string; name: LocalizedText; page: number; entry?: string; hint: LocalizedText; base: TypeBase; tables: RawTable[] }
type RawData = { shared: Record<string, RawTable>; types: RawType[] }

const raw = data as unknown as RawData

/** The types, with their tables' text (an archon's from the base archon entry, found by `entryOf`). */
export function monsterTypes(entryOf: (id: string) => Entry | undefined): MonsterType[] {
  return raw.types.map((type) => {
    const entry = type.entry ? entryOf(type.entry) : undefined
    const text = (o: RawOption): LocalizedText =>
      o.lines && entry ? withoutRoll(linesText(entry, o.lines)) : o.de ? { en: o.en ?? '', de: o.de } : { en: o.en ?? '' }
    const tables = type.tables.map((t): MakingTable => {
      const shared = t.shared ? raw.shared[t.shared] : undefined
      const from = { ...shared, ...t, options: t.options ?? shared?.options ?? [] }
      const heading = from.lines && entry ? withoutRoll(linesText(entry, [from.lines])) : from.heading ?? { en: t.id }
      return {
        id: t.id,
        heading,
        page: from.page,
        die: from.die ?? 12,
        pick: from.pick ?? 1,
        options: from.options.map((o, i) => ({
          id: `${t.id}-${i + 1}`,
          roll: o.roll,
          text: text(o),
          ...(o.as ? { as: o.as } : {}),
          ...(o.instinct ? { instinct: o.instinct } : {}),
          ...(o.effect ? { effect: o.effect } : {}),
          ...(o.rollTwice ? { rollTwice: true as const } : {}),
          ...(o.rollAgain ? { rollAgain: true as const } : {}),
        })),
      }
    })
    return { id: type.id, name: type.name, page: type.page, hint: type.hint, base: type.base, tables }
  })
}

/** "Heading (1d12)" for a table's die. */
export const tableDie = (table: MakingTable) => `1d${table.die}`

/**
 * Rolls a table: the options it gives. "Roll twice" rolls two more (never itself again), "and roll
 * again" keeps the option and rolls once more; never the same option twice, never more than `pick`.
 */
export function rollMakingTable(table: MakingTable, random: () => number = Math.random): string[] {
  const picked: string[] = []
  const once = (depth: number, plainOnly: boolean) => {
    // A reroll ("1d10 twice") skips the options that roll again.
    const options = plainOnly ? table.options.filter((o) => !o.rollTwice && !o.rollAgain) : table.options
    const die = plainOnly ? Math.max(...options.map((o) => Number(o.roll.split('-').pop()))) : table.die
    const n = 1 + Math.floor(random() * die)
    const option = options.find((o) => covers(o.roll, n))
    if (!option) return
    if (option.rollTwice) {
      if (depth < 2) {
        once(depth + 1, true)
        once(depth + 1, true)
      }
      return
    }
    if (!picked.includes(option.id)) picked.push(option.id)
    if (option.rollAgain && depth < 2) once(depth + 1, true)
  }
  once(0, false)
  // "Pick 1-3": rolls 1…pick times.
  if (table.pick > 1 && !table.options.some((o) => o.rollTwice || o.rollAgain)) {
    const times = 1 + Math.floor(random() * table.pick)
    for (let i = 1; i < times * 4 && picked.length < times; i++) once(0, false)
  }
  return picked.slice(0, table.pick)
}
