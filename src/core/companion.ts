// A follower's HP, armor and damage worked out from what is picked (asked by the user, 2026-12-06):
// the Animal Companion's type prints a base ("HP 5; Armor 1 (size); Damage d4 (hand)"), its traits
// add to it ("+4 HP", "+1 armor (agility)", "Improved damage die (d6)", "Damage is +2 damage,
// forceful", "Damage is messy, 1 piercing", "large (+4 HP, +1 damage, +close)"), and so does Beast of
// Legend ("They get +4 HP and +1 armor"). The book has you add these up by hand.
import type { Block, BlockValue, ChoiceBlock, Entry, LocalizedText } from './model'
import { pickedOptions, valueReference } from './sheet'

export type FollowerStats = {
  hp: number
  armor: number
  /** "d6+2" */
  damage: string
  /** Damage tags, base first: "hand", "close", "forceful", "1 piercing" (German from the German text). */
  tags: LocalizedText[]
}

type Stats = { hp: number; armor: number; die: string; bonus: number; tags: LocalizedText[] }

const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

/** The words in italics, in order: the tags in "Schaden ist <i>blutig</i>, 1 durchdringend". */
const italics = (html = '') => [...html.matchAll(/<i>([^<]+)<\/i>/g)].flatMap((m) => m[1].split(',').map((word) => word.trim()))

/** Tags printed in the last brackets: "(<i>hand, grabby</i>)", "(<i>Hand</i>, <i>nah</i>)". */
const bracketTags = (html = '') =>
  (/\(([^)]*)\)\s*$/.exec(plain(html))?.[1] ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

/** English and German side by side; German only where the two line up. */
function pairUp(en: string[], de: string[]): LocalizedText[] {
  return en.map((word, i) => (de.length === en.length ? { en: word, de: de[i] } : { en: word }))
}

/** "HP 5; Armor 1 (size); Damage d4 (hand)" → the base numbers. */
function readBase(text: LocalizedText): Stats | undefined {
  const line = plain(text.en)
  const hp = /\bHP (\d+)/.exec(line)
  const damage = /\bDamage (d\d+)(?:\+(\d+))?/.exec(line)
  if (!hp || !damage) return undefined
  const armor = /\bArmor (\d+)/.exec(line)
  return {
    hp: Number(hp[1]),
    armor: armor ? Number(armor[1]) : 0,
    die: damage[1],
    bonus: Number(damage[2] ?? 0),
    tags: pairUp(bracketTags(text.en), bracketTags(text.de)),
  }
}

const tag = (en: string, de: string | undefined): LocalizedText => (de ? { en, de } : { en })

/** What one picked trait or Beast of Legend pick changes. */
function apply(stats: Stats, label: LocalizedText): void {
  const text = plain(label.en)
  const de = italics(label.de)
  let m: RegExpExecArray | null
  if ((m = /^\+(\d+) HP$/.exec(text))) stats.hp += Number(m[1])
  else if ((m = /^\+(\d+) armor\b/.exec(text))) stats.armor += Number(m[1])
  else if ((m = /Improved damage die \((d\d+)\)/.exec(text))) stats.die = m[1]
  else if ((m = /^Damage is \+(\d+) damage, (\w+)/.exec(text))) {
    stats.bonus += Number(m[1])
    stats.tags.push(tag(m[2], de[0]))
  } else if ((m = /^Damage is (\w+), (\d+) piercing/.exec(text))) {
    stats.tags.push(tag(m[1], de[0]), { en: `${m[2]} piercing`, de: `${m[2]} durchdringend` })
  } else if ((m = /^large \(\+(\d+) HP, \+(\d+) damage, \+(\w+)\)/.exec(text))) {
    stats.hp += Number(m[1])
    stats.bonus += Number(m[2])
    const range = m[3]
    if (!stats.tags.some((t) => t.en === range)) stats.tags.push(tag(range, de.at(-1)))
  } else if ((m = /\+(\d+) HP and \+(\d+) armor/.exec(text))) {
    stats.hp += Number(m[1])
    stats.armor += Number(m[2])
  }
}

/** The picked option of `choice` whose text prints a base (HP …; Damage …), with its base. */
function pickedBase(entry: Entry, choice: ChoiceBlock, values: Record<string, BlockValue>) {
  for (const id of pickedOptions(values[valueReference(entry.id, choice.id)], choice)) {
    const option = choice.options.find((o) => o.id === id)
    const text = option?.details?.find((b) => b.type === 'text')
    const base = text?.type === 'text' ? readBase(text.text) : undefined
    if (option && base) return { option, base }
  }
  return undefined
}

/**
 * HP, armor and damage of a follower sheet with a picked type, or undefined if it has none (or none
 * is picked yet). Traits count as picked as the sheet shows them (what the book prints ticked too).
 */
export function followerStats(entry: Entry | undefined, values: Record<string, BlockValue>): FollowerStats | undefined {
  if (!entry || entry.kind !== 'insert') return undefined
  const choices = entry.blocks.filter((b): b is ChoiceBlock => b.type === 'choice')
  for (const choice of choices) {
    const found = pickedBase(entry, choice, values)
    if (!found) continue
    const stats: Stats = { ...found.base, tags: [...found.base.tags] }
    const nested = (found.option.details ?? []).filter((b): b is ChoiceBlock => b.type === 'choice')
    const others = choices.filter((c) => c !== choice)
    for (const list of [...nested, ...others]) {
      for (const id of pickedOptions(values[valueReference(entry.id, list.id)], list)) {
        const option = list.options.find((o) => o.id === id)
        if (option) apply(stats, option.label)
      }
    }
    return { hp: stats.hp, armor: stats.armor, damage: stats.bonus ? `${stats.die}+${stats.bonus}` : stats.die, tags: stats.tags }
  }
  return undefined
}

/** Whether a block is the follower's HP track, whose maximum `followerStats` works out. */
export function isFollowerHp(block: Block): boolean {
  return block.type === 'track' && block.id === 'hp'
}
