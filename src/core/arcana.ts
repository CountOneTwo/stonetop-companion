// Arcana a character holds (step 5.3, GEAR.md 4, DATA_MODEL.md 7). Decided 2026-12-06 (the user):
//   - "+ Arcanum" on the Gear tab adds one as a carried copy in the inventory: unknown side only, or
//     already unlocked (the Seeker's mastered one);
//   - until the GM tools exist, the player taps Reveal once the GM says so (it can be hidden again);
//   - outside a character (finder, reference) the hidden side is a folded spoiler for the GM.
// A minor arcanum's entry name is its true name ("Flaming Sword"), part of the hidden side: while it is
// hidden, its first heading ("A rusty steel blade") is shown instead.
// The boxes and tracks of an arcanum are kept by the arcanum's entry id, like any entry's.
import type { Entry, EntryListBlock, InventoryItem, ItemBlock, LocalizedText, TextBlock } from './model'
import { isWeapon, type Carried } from './load'

type EntryOf = (id: string) => Entry | undefined

/** Whether the entry has a part the GM reveals later. */
export const hasHiddenSide = (entry: Entry): boolean => entry.blocks.some((b) => b.hidden)

const headings = (entry: Entry) => entry.blocks.filter((b): b is TextBlock => b.type === 'text' && b.style === 'heading')

/** The name the unknown side goes by: a minor arcanum's first heading, when its true name is hidden. */
export function unknownName(entry: Entry): LocalizedText | undefined {
  if (entry.kind !== 'arcanum') return undefined
  const all = headings(entry)
  const trueName = all.find((h) => h.hidden && h.text.en === entry.name.en)
  const first = all.find((h) => !h.hidden)
  return trueName && first ? first.text : undefined
}

/** The name to show: the true name once revealed, the unknown side's otherwise. */
export const shownName = (entry: Entry, revealed: boolean): LocalizedText => (revealed ? entry.name : (unknownName(entry) ?? entry.name))

/** The arcana among the carried copies, with their entries. */
export function arcanaHeld(inventory: InventoryItem[], entryOf: EntryOf): { item: InventoryItem; entry: Entry }[] {
  return inventory.flatMap((item) => {
    const entry = entryOf(item.entryId)
    return entry?.kind === 'arcanum' ? [{ item, entry }] : []
  })
}

/** An artifact or treasure found in a Book II chapter (2026-12-12, tools/converter/artifacts.ts). */
export const isFoundThing = (entry: Entry): boolean => entry.kind === 'item' && (entry.tags.includes('artifact') || entry.tags.includes('treasure'))

/**
 * Everything carried as an entry of its own: the arcana, and items (an artifact or treasure, an item the
 * GM gave), each with its card on the Gear tab (2026-12-12).
 */
export function thingsHeld(inventory: InventoryItem[], entryOf: EntryOf): { item: InventoryItem; entry: Entry }[] {
  return inventory.flatMap((item) => {
    const entry = entryOf(item.entryId)
    return entry?.kind === 'arcanum' || entry?.kind === 'item' ? [{ item, entry }] : []
  })
}

/** The arcana kept on the character (not stored away) that are things to carry: their load, tags, as a weapon. */
export function arcanaCarried(inventory: InventoryItem[], entryOf: EntryOf): Carried[] {
  return thingsHeld(inventory, entryOf).flatMap(({ item, entry }) => {
    // The tags of the side known: a minor arcanum's true side has its own ("+1 damage, 1 piercing").
    const box = entry.blocks.filter((b): b is ItemBlock => b.type === 'item' && (!b.hidden || !!item.revealed)).at(-1)
    if (!item.equipped || !box) return []
    const name = shownName(entry, !!item.revealed)
    const details: LocalizedText | undefined = box.details && { en: `(${box.details.en})`, ...(box.details.de ? { de: `(${box.details.de})` } : {}) }
    return [{ key: `arcanum:${item.id}`, name, load: box.small ? 0 : box.load, details, weapon: isWeapon(details?.en), ...(box.small ? { small: true } : {}) }]
  })
}

/** The arcana not held yet, for "+ Arcanum": minor and major, A–Z by the name shown before unlocking. */
export function arcanaToAdd(all: Entry[], inventory: InventoryItem[], language: 'en' | 'de'): Entry[] {
  const held = new Set(inventory.map((i) => i.entryId))
  const name = (e: Entry) => {
    const n = shownName(e, false)
    return (language === 'de' ? (n.de ?? n.en) : n.en).toLowerCase()
  }
  return all.filter((e) => (e.kind === 'arcanum' || isFoundThing(e)) && !held.has(e.id)).sort((a, b) => name(a).localeCompare(name(b)))
}

/** Minor or major: a major arcanum's hidden side starts at "Mysteries of …". */
export const isMajorArcanum = (entry: Entry): boolean => entry.kind === 'arcanum' && entry.tags.includes('major-arcanum')


const ruleId = /^rule-\d+\//
const plainText = (html: string) => html.replace(/<[^>]+>/g, '').trim()
type Block = Entry['blocks'][number]

/** A block that starts a rule: "When you …" (or "Whenever"), or the trigger line printed before one. */
const startsRule = (b: Block) => b.type === 'trigger' || (b.type === 'text' && b.style !== 'heading' && /^(When|Whenever)\b/.test(plainText(b.text.en)))

/**
 * A block that goes on with the rule before it: the dice and results, a track, the questions or
 * options listed under it, and text that carries on ("+CHA: on a 10+ …", "On a 6- …", "1d6 today's
 * food is…", the lines of that table), or text after a line that ends mid-sentence ("…, roll").
 */
function carriesOn(b: Block, before: Block | undefined, rule: string | undefined): boolean {
  if (rule && b.id.startsWith(rule)) return true
  if (b.type === 'roll' || b.type === 'results' || b.type === 'track') return true
  if (b.type !== 'text' || b.style === 'heading') return false
  if (b.style === 'bullet' || b.style === 'question') return true
  const text = plainText(b.text.en)
  if (/^([a-z+]|On a\b|\d)/.test(text)) return true
  const last = before?.type === 'text' ? plainText(before.text.en) : ''
  return last !== '' && !/[.!?)"”]$/.test(last)
}

/** The name a rule goes by: what triggers it ("Spend a few days practicing …"), in both languages. */
function ruleName(first: Block, fallback: LocalizedText): LocalizedText {
  // "When you …": the words in bold, or up to the first comma. English reads as an order ("Don the
  // cloak"); German keeps its "Wenn du …", its verb coming last ("Wenn du den Umhang anlegst"). A rule
  // about something else ("When the spell ends") keeps its opening.
  const of = (html: string | undefined, you: RegExp, keep: string) => {
    if (!html) return undefined
    const text = plainText(html)
    const clause = (t: string) => t.split(/[,:]/)[0].trim().replace(/[\s,;:.…]+$/, '')
    if (!you.test(text)) return clause(text) || undefined
    const bold = /<b>(?:<i>)?([^<]+)(?:<\/i>)?<\/b>/.exec(html)?.[1]
    const words = (bold ? bold.trim().replace(/[\s,;:.…]+$/, '') : clause(text.replace(you, '')))
    return words ? keep + words : undefined
  }
  const block = first.type === 'trigger' || first.type === 'text' ? first.text : undefined
  const en = of(block?.en, /^(When(ever)? you)\s+/i, '')
  if (!en) return fallback
  const de = of(block?.de, /^(Wenn du|Sobald du|Immer wenn du)\s+/i, 'Wenn du ')
  return { en: en.charAt(0).toUpperCase() + en.slice(1), ...(de ? { de: de.charAt(0).toUpperCase() + de.slice(1) } : {}) }
}

/**
 * An arcanum's moves for the Moves tab (decided 2026-12-06, the user: they belong there too, minding
 * the hidden side): its named moves (Inflame, Burning Hatred, …) and its own rules. Since 2026-12-12
 * (the user: the cracked flute's were missing) every "When you …" rule is one, each its own card named
 * by its trigger, with the dice, results, boxes and lines that go with it (Noruba's Acumen); the
 * hidden side's only once revealed. `more` says the hidden side has moves of its own.
 * A rule card's id is the arcanum's plus "#rule-n"; its boxes are the arcanum's (`ruleOwner`).
 */
export function arcanumMoves(entry: Entry, revealed: boolean, entryOf: EntryOf): { rules: Entry[]; moves: Entry[]; more: boolean } {
  const known = (b: Block) => !b.hidden || revealed
  const blocks = entry.blocks
  const groups: Block[][] = []
  let current: Block[] | undefined
  let rule: string | undefined
  blocks.forEach((b, i) => {
    const prefix = ruleId.exec(b.id)?.[0]
    // A rule that starts mid-way ("After the GM answers, roll +INT"): it goes with the "When you …" before it.
    if (prefix && prefix !== rule && current && !startsRule(b)) {
      rule = prefix
      current.push(b)
      return
    }
    const sameTrigger = current && b.type === 'text' && current.at(-1)?.type === 'trigger' && prefix === rule
    if (startsRule(b) && !sameTrigger && !(prefix && prefix === rule)) {
      current = [b]
      rule = prefix
      groups.push(current)
      return
    }
    if (current && carriesOn(b, blocks[i - 1], rule)) current.push(b)
    else {
      current = undefined
      rule = undefined
    }
  })
  const rules = groups
    .map((group) => group.filter(known))
    .filter((group) => group.length > 0 && known(group[0]))
    .map((group, n): Entry => ({ ...entry, id: `${entry.id}#rule-${n + 1}`, kind: 'move', tags: ['arcanum-rule'], name: ruleName(group[0], shownName(entry, revealed)), blocks: group, links: [] }))
  const moves = entry.blocks
    .filter((b): b is EntryListBlock => b.type === 'entry-list' && known(b))
    .flatMap((list) => list.entryIds.map(entryOf))
    .filter((move): move is Entry => move?.kind === 'move')
  const more = !revealed && entry.blocks.some((b) => b.hidden && (b.type === 'entry-list' || b.type === 'roll' || startsRule(b)))
  return { rules, moves, more }
}

/** The arcanum a rule card on the Moves tab belongs to ("arcanum/x#rule-2" → "arcanum/x"). */
export const ruleOwner = (id: string): string => id.replace(/#rule-\d+$/, '')
