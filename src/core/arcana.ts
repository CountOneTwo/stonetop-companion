// Arcana a character holds (step 5.3, GEAR.md 4, DATA_MODEL.md 7). Decided 2026-12-06 (the user):
//   - "+ Arcanum" on the Gear tab adds one as a carried copy in the inventory: unknown side only, or
//     already unlocked (the Seeker's mastered one);
//   - until the GM tools exist, the player taps Reveal once the GM says so (it can be hidden again);
//   - outside a character (finder, reference) the hidden side is a folded spoiler for the GM.
// A minor arcanum's entry name is its true name ("Flaming Sword"), part of the hidden side: while it is
// hidden, its first heading ("A rusty steel blade") is shown instead.
// The boxes and tracks of an arcanum are kept by the arcanum's entry id, like any entry's.
import type { Entry, InventoryItem, ItemBlock, LocalizedText, TextBlock } from './model'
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

/** The arcana kept on the character (not stored away) that are things to carry: their load, tags, as a weapon. */
export function arcanaCarried(inventory: InventoryItem[], entryOf: EntryOf): Carried[] {
  return arcanaHeld(inventory, entryOf).flatMap(({ item, entry }) => {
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
  return all.filter((e) => e.kind === 'arcanum' && !held.has(e.id)).sort((a, b) => name(a).localeCompare(name(b)))
}

/** Minor or major: a major arcanum's hidden side starts at "Mysteries of …". */
export const isMajorArcanum = (entry: Entry): boolean => entry.kind === 'arcanum' && entry.tags.includes('major-arcanum')

