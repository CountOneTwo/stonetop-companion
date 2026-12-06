// Converts the Inventory insert (Book I, p. 142, GEAR.md): the insert itself, as a page to read
// (load levels, Undefined, small items, the Prosperity row), plus one entry per item, so that the
// gear picker can add it to a character's inventory.
//   - "◇◇ <b>Maul</b>, iron (<i>close</i>, …)": ◇ in front is the load, the rest is printed as is;
//     two items can share a line ("◇ <b>Rope</b>, ~25 ft ◇ <b>Shovel</b>").
//   - ◇ after a word ("◇◇◇ hours", "4+Prosperity uses ◇◇◇◇◇◇", "◇ low ammo") are boxes to mark off:
//     a track next to the item.
//   - Small items (the checkbox list) have no load.
// Its two columns were glued together by the extraction: those lines are fixed by hand
// (corrections.ts → inventoryLines) and flagged until checked against the book.
import type { Block, ChoiceBlock, Entry, TrackBlock } from '../../src/core/model'
import { inventoryBlankLines, inventoryLines, inventoryLinesChecked } from './corrections'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug } from './inline'
import { parseSource, type Marker } from './markers'

export type InventoryResult = { entries: Entry[]; flags: Flag[] }

const insertId = 'insert/inventory'

/**
 * The book prints the items in groups by kind, with space between and no headings (Book I p. 142);
 * the headings are ours (decided 2026-12-06), keyed by the first item of each group. Within a group
 * the book goes A–Z only sometimes (Torch, Oil lamp, Extra oil, Firewood).
 */
type Group = [firstEntryId: string, en: string, de: string]
const itemGroups: Group[] = [
  ['item/supplies', 'Supplies', 'Vorräte'],
  ['item/mess-kit', 'Food & sleep', 'Essen & Schlafen'],
  ['item/blanket', 'Clothes & travel', 'Kleidung & Reisebedarf'],
  ['item/torch', 'Light & fire', 'Licht & Feuer'],
  ['item/hatchet', 'Tools & weapons: hand', 'Werkzeug & Waffen: Hand'],
  ['item/mattock', 'Tools & weapons: close', 'Werkzeug & Waffen: nah'],
  ['item/spear', 'Spears', 'Speere'],
  ['item/bow-and-iron-arrows', 'Ranged', 'Fernkampf'],
  ['item/shield', 'Armor & warmth', 'Rüstung & Wärme'],
]
const smallItemGroups: Group[] = [
  ['item/knife-or-dagger', 'Weapons', 'Waffen'],
  ['item/rushlight', 'Light & fire', 'Licht & Feuer'],
  ['item/needle-and-thread', 'Handy things', 'Nützliches'],
  ['item/awl', 'Odds & ends', 'Kleinkram'],
]

function groupsFor(groups: Group[], list: Entry[], flags: FlagList) {
  for (const [id] of groups) {
    if (!list.some((e) => e.id === id)) flags.add(`Item group starts at "${id}", which is not in the list.`, undefined, insertId)
  }
  return groups.map(([firstEntryId, en, de]) => ({ label: { en, de }, firstEntryId }))
}

/** One item from "◇ <b>Name</b> rest". */
function item(lineHtml: string, small: boolean, page: number | undefined): Entry | undefined {
  // "<b>Knife</b> or <b>dagger</b>, iron": both words are the name.
  const m = /^(◇*)\s*<b>([^<]+)<\/b>((?:\s+or\s+<b>[^<]+<\/b>)?)\s*(.*)$/.exec(lineHtml.trim())
  if (!m) return undefined
  const [, diamonds, first, alternative, rest] = m
  const name = alternative ? `${first} ${plainText(alternative)}` : first
  // After the name, the page prints circles to mark off ("○○○ hours", "uses ○○○○○○", "○ low ammo, ○ all out");
  // the source turned them into ◇.
  const details = rest.replace(/^,\s*/, '').replace(/◇/g, '○').replace(/\s+\)/g, ')').trim()
  const blocks: Block[] = [{ id: 'item', type: 'item', load: diamonds.length, ...(details ? { details: english(details) } : {}), ...(small ? { small: true } : {}) }]
  const boxes = (details.match(/○/g) ?? []).length
  if (boxes > 0) {
    const label = /hours/.test(details) ? 'Hours' : /uses/.test(details) ? 'Uses' : /all out/.test(details) ? 'Ammo' : 'Marks'
    // "4+Prosperity uses": the boxes follow the Prosperity (decided 2026-12-06, the user).
    const plus = /(\d+)\s*\+\s*Prosperity uses/i.exec(details)
    blocks.push({ id: 'uses', type: 'track', label: english(label), style: 'boxes', maximum: boxes, ...(plus ? { prosperityUses: { base: Number(plus[1]) } } : {}) } satisfies TrackBlock)
  }
  return {
    id: `item/${slug(plainText(name))}`,
    kind: 'item',
    source: { type: 'book', book: 'I', page },
    name: english(plainText(name)),
    tags: [small ? 'small-item' : 'inventory-item'],
    blocks,
    links: [insertId],
  }
}

/** The source lines with the hand corrections applied. */
function correctedMarkers(text: string, flags: FlagList): Marker[] {
  const used = new Set<string>()
  const lines = text.split(/\r?\n/).flatMap((line) => {
    const fixed = inventoryLines[line]
    if (!fixed) return [line]
    used.add(line)
    return fixed
  })
  for (const line of Object.keys(inventoryLines)) {
    if (!used.has(line)) flags.add(`Hand correction for "${line.replace('\t', ' ')}": line not found.`, undefined, insertId)
  }
  return parseSource(lines.join('\n')).markers
}

export function convertInventory(text: string, file: string): InventoryResult {
  const flags = new FlagList(file)
  const source = parseSource(text)
  const page = Number(source.markers.find((m) => m.tag === 'PAGE')?.args[0]) || undefined
  const markers = correctedMarkers(text, flags)
  const blocks: Block[] = []
  const items: Entry[] = []
  const smallItems: Entry[] = []
  let section = ''
  let load: ChoiceBlock | undefined
  const prosperity: string[] = []
  const add = (entry: Entry | undefined, line: number, list: Entry[]) => {
    if (!entry) return flags.add('An item line that could not be read.', line, insertId)
    if ([...items, ...smallItems].some((e) => e.id === entry.id)) return flags.add(`Two items named "${entry.name.en}".`, line, insertId)
    list.push(entry)
  }
  for (const m of markers) {
    const h = cleanInline(m.args[0] ?? '')
    const plain = plainText(h)
    if (m.tag === 'H3') {
      section = plain
      blocks.push({ id: `heading/${slug(plain)}`, type: 'text', style: 'heading', text: english(h) })
      continue
    }
    if (m.tag === 'B' && /^For a /.test(plain)) {
      // "For a light load (quick & quiet), mark up to 3": the load you go out with (GEAR.md 2).
      if (!load) {
        load = { id: 'load', type: 'choice', label: english('Load'), pick: 1, options: [] }
        blocks.push(load)
      }
      const name = /<b>([^<]+)<\/b>/.exec(h)?.[1] ?? plain
      load.options.push({ id: slug(name), label: english(h.replace(/^For a /, '')) })
      continue
    }
    if (m.tag === 'C' && section === 'Prosperity') {
      prosperity.push(h)
      continue
    }
    if (m.tag === 'WRITE') {
      // "Other things (animals, kits, stashed items, etc.)": room to write.
      blocks.push({ id: 'other-things', type: 'fill-in', label: english(h), multiline: true })
      continue
    }
    if (m.tag === 'C' && section === 'Small items') {
      add(item(h, true, page), m.line, smallItems)
      continue
    }
    if (m.tag !== 'P') continue
    // "Undefined ◇◇◇◇◇◇◇◇◇" / "Undefined □□□□□□" (small items): boxes for Have What You Need.
    // You mark 4+Prosperity small items when you Outfit, so the □ row has that many (decided 2026-12-06).
    if (/^<b>Undefined<\/b>/.test(h)) {
      const small = section === 'Small items'
      blocks.push({ id: small ? 'undefined-small' : 'undefined', type: 'track', label: english(small ? 'Undefined small items' : 'Undefined'), style: 'boxes', maximum: (plain.match(/[◇□]/g) ?? []).length, ...(small ? { prosperityUses: { base: 4 } } : {}) })
      continue
    }
    if (/^◇+\s*<b>/.test(h)) {
      // Two items can share a line: "◇ <b>Blanket</b> (<i>warm</i>) ◇ <b>Change of clothes</b>".
      for (const part of h.split(/\s+(?=◇+\s*<b>)/)) add(item(part, false, page), m.line, items)
      continue
    }
    blocks.push({ id: `text-${blocks.filter((b) => b.type === 'text').length + 1}`, type: 'text', style: 'paragraph', text: english(h) })
  }
  // Lists and fields go where the book prints them: each right before the next heading.
  const before = (headingId: string, block: Block) => {
    const at = blocks.findIndex((b) => b.id === headingId)
    blocks.splice(at < 0 ? blocks.length : at, 0, block)
  }
  before('heading/possessions-items-loot', { id: 'items', type: 'entry-list', label: english('Items'), entryIds: items.map((e) => e.id), groups: groupsFor(itemGroups, items, flags) })
  // Lines to write your own items on, with their load printed in front (◇ or ◇◇).
  const blank = (n: number, load: number) => ({ id: `line-${n + 1}`, label: english('___'), blank: true, ...(load ? { load } : {}) })
  const possessions = inventoryBlankLines.possessions
  const afterPossessions = blocks.findIndex((b) => b.id === 'heading/possessions-items-loot') + 1
  blocks.splice(afterPossessions, 0, {
    id: 'possessions',
    type: 'choice',
    label: english('Possessions, items, loot'),
    pick: possessions.length,
    minimumPick: 0,
    options: possessions.map((load, n) => blank(n, load)),
    addsToInventory: true,
  })
  before('heading/prosperity', { id: 'small-items', type: 'entry-list', label: english('Small items'), entryIds: smallItems.map((e) => e.id), groups: groupsFor(smallItemGroups, smallItems, flags) })
  before('heading/prosperity', {
    id: 'other-small-items',
    type: 'choice',
    label: english('Other small items'),
    pick: inventoryBlankLines.smallItems,
    minimumPick: 0,
    options: Array.from({ length: inventoryBlankLines.smallItems }, (_, n) => blank(n, 0)),
    addsToInventory: true,
  })
  // The Prosperity row: the steading's Prosperity, ticked, says what gear is like.
  if (prosperity.length) {
    // "-1 Gear is crude" → id "minus-1", "+2 x=2 piercing" → "plus-2".
    const valueId = (line: string) => {
      const value = plainText(line).split(' ')[0]
      return value.startsWith('-') ? `minus-${value.slice(1)}` : `plus-${value.replace('+', '')}`
    }
    blocks.push({ id: 'prosperity', type: 'choice', label: english('Prosperity'), pick: 1, options: prosperity.map((line) => ({ id: valueId(line), label: english(line) })) })
  }
  if (!inventoryLinesChecked) {
    flags.add(`${Object.keys(inventoryLines).length} lines were untangled by hand (the source glued two columns together; "…" marks text cut off in the source); check against the book.`, undefined, insertId)
  }
  const insert: Entry = {
    id: insertId,
    kind: 'insert',
    source: { type: 'book', book: 'I', page },
    name: english(source.title),
    tags: ['insert'],
    blocks,
    links: [...items, ...smallItems].map((e) => e.id),
  }
  return { entries: [insert, ...items, ...smallItems], flags: flags.flags }
}
