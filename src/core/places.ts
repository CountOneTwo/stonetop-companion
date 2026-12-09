// Places (step 8.6, decided 2026-12-07, the user; GM_SCREEN.md 4b): the regions and sites of Book II as
// entries of kind `place`, and the GM's own locations. A place's pick-or-roll lists ("1d12 terrain")
// work like the monster tables: chips to pick, 🎲 to roll, kept on your copy (a board card or a library
// copy). The GM-only sections are hidden blocks (Give to player leaves them out unless revealed). The
// monsters and arcana a place mentions are its links: offered as one-tap attachments on a board card.
import type { Entry, LocalizedText, TextBlock } from './model'
import { customId } from './libraryEntries'
import { covers, type MonsterOption, type MonsterTable } from './monsterOptions'

export const isPlace = (entry: Entry | undefined): boolean => entry?.kind === 'place'
/** A place or a lore entry (9.6): both have pick-or-roll tables, links and local moves. */
export const isTabled = (entry: Entry | undefined): boolean => entry?.kind === 'place' || entry?.kind === 'lore'
/** The same, from an id alone (a book place or lore entry). */
export const tabledId = (id: string): boolean => id.startsWith('place/') || id.startsWith('lore/')

/** The library's and the finder's lore groups (9.6), in order, by tag. */
export const loreGroupOrder = ['gods', 'peoples', 'lords', 'powers'] as const
export function loreGroups(lore: Entry[]): { group: (typeof loreGroupOrder)[number]; entries: Entry[] }[] {
  return loreGroupOrder.map((group) => ({ group, entries: lore.filter((e) => e.tags.includes(`lore/${group}`)) })).filter((g) => g.entries.length)
}
export const isRegion = (entry: Entry): boolean => entry.tags.includes('place/region')

/** The region a site lies in (its id), if any. */
export const regionOf = (entry: Entry): string | undefined => {
  const tag = entry.tags.find((t) => t.startsWith('place-region/'))
  return tag ? `place/${tag.slice('place-region/'.length)}` : undefined
}

const headingId = /^table-(\d+)$/
const dieOf = (text: string) => Number(/^\s*(?:<[^>]+>)*\s*\d*d(\d+)\b/.exec(text)?.[1]) || 0
const rollOf = (text: string) => /^\s*(?:<[^>]+>)*\s*(\d+)(?:\s*[-–]\s*(\d+))?\s/.exec(text)

/** A row with its own bullet lines (the Makers' sites, 9.6): "The Forge Lords: The Huffel Peaks · Gordin's Delve · …". */
function withItems(row: TextBlock, items: TextBlock[]): LocalizedText {
  const head = (s: string) => s.replace(/^\s*\d+(?:-\d+)?\s+/, '')
  const en = `${head(row.text.en)} ${items.map((i) => i.text.en).join(' · ')}`
  const de = row.text.de && items.every((i) => i.text.de) ? `${head(row.text.de)} ${items.map((i) => i.text.de).join(' · ')}` : undefined
  return de ? { en, de } : { en }
}

/** A row with a table printed inside it: "A dozen or so... (roll 1d6 or pick) 1 … children 2 …". */
const nestedStart = /^(.*?\((?:[^()]*?\s)?d?\d*d(\d+)\b[^()]*\))\s+(\d+(?:-\d+)?\s.*)$/
/** Splits "1 … a 2 … b 5-6 … c" into its numbered items (a number before ")" is a page, not an item). */
const nestedItems = (text: string): { roll: string; text: string }[] =>
  text.split(/\s(?=\d+(?:-\d+)?\s)/).flatMap((part) => {
    const m = /^(\d+(?:-\d+)?)\s+(.*)$/.exec(part.trim())
    return m ? [{ roll: m[1], text: m[2].trim() }] : []
  })

/** The table inside a row, if the row prints one (both languages split alike, or English only). */
function nestedTable(row: TextBlock): { head: LocalizedText; table: MonsterTable } | undefined {
  const en = nestedStart.exec(row.text.en)
  if (!en) return undefined
  const items = nestedItems(en[3])
  const die = Number(en[2])
  if (items.length < 2) return undefined
  const de = row.text.de ? nestedStart.exec(row.text.de) : null
  const itemsDe = de ? nestedItems(de[3]) : []
  const both = itemsDe.length === items.length
  const id = `${row.id}/nested`
  const strip = (s: string) => s.replace(/^\s*\d+(?:-\d+)?\s+/, '')
  return {
    head: both && de ? { en: strip(en[1]), de: strip(de[1]) } : { en: strip(en[1]) },
    table: {
      id,
      heading: row.id,
      headingText: { en: `1d${die}`, ...(both ? { de: `1W${die}` } : {}) },
      die,
      pick: items.length,
      adds: true,
      under: row.id,
      options: items.map((item, i) => ({ id: `${id}-${i + 1}`, roll: item.roll, blocks: [row.id], text: both ? { en: item.text, de: itemsDe[i].text } : { en: item.text } })),
    },
  }
}

/**
 * A place's pick-or-roll tables, read from its blocks: the heading `table-N` ("1d12 terrain"), its rows
 * `table-N-row-K` ("8-9 Steep slope…"). Several picks each (9.5, decided 2026-12-08): tap to pick or
 * unpick, 🎲 adds the rolled row. A table printed inside a row is a table of its own, drawn under that
 * row (`under`). Rows the die can't roll are left out. Picks are kept by row id, so old picks stay valid.
 */
export function placeTables(entry: Entry): MonsterTable[] {
  if (!isTabled(entry)) return []
  const tables: MonsterTable[] = []
  for (const block of entry.blocks) {
    const n = headingId.exec(block.id)?.[1]
    if (!n || block.type !== 'text') continue
    const die = dieOf(block.text.en)
    const nested: MonsterTable[] = []
    const options: MonsterOption[] = entry.blocks
      .filter((b): b is TextBlock => b.type === 'text' && b.id.startsWith(`table-${n}-row-`) && !b.id.includes('-item-'))
      .flatMap((row) => {
        const m = rollOf(row.text.en)
        if (!m) return []
        const inner = nestedTable(row)
        if (inner) nested.push(inner.table)
        const items = entry.blocks.filter((b): b is TextBlock => b.type === 'text' && b.id.startsWith(`${row.id}-item-`))
        return [{ id: row.id, roll: m[2] ? `${m[1]}-${m[2]}` : m[1], blocks: [row.id], ...(inner ? { text: inner.head } : items.length ? { text: withItems(row, items) } : {}) }]
      })
    if (die && options.length) tables.push({ id: block.id, heading: block.id, die, pick: options.length, adds: true, options }, ...nested)
  }
  return tables
}

/** Whether every number the die can roll leads to a row (a table read whole). */
export const tableComplete = (table: MonsterTable): boolean => Array.from({ length: table.die }, (_, i) => i + 1).every((n) => table.options.some((o) => covers(o.roll, n)))

/** The places grouped for the library and the finder: Stonetop and the Makers' Roads first, then each region with its sites, A–Z. */
export function placeGroups(places: Entry[], name: (e: Entry) => string): { region?: Entry; places: Entry[] }[] {
  const byName = (a: Entry, b: Entry) => name(a).localeCompare(name(b))
  const regions = places.filter(isRegion).sort(byName)
  const regionIds = new Set(regions.map((r) => r.id))
  const loose = places.filter((p) => !isRegion(p) && !regionIds.has(regionOf(p) ?? '')).sort(byName)
  return [
    ...(loose.length ? [{ places: loose }] : []),
    ...regions.map((region) => ({ region, places: [region, ...places.filter((p) => regionOf(p) === region.id).sort(byName)] })),
  ]
}

/** A new location of the GM's own (+ Location): a name and an empty text to write. */
export function newLocation(name: string, words: { text: string }): Entry {
  const text: LocalizedText = { en: words.text }
  return { id: customId('place'), kind: 'place', source: { type: 'custom' }, name: { en: name.trim() }, tags: ['place', 'place/site'], blocks: [{ id: 'text-1', type: 'text', style: 'paragraph', text }], links: [] }
}

/**
 * Auto-link: the entries a place mentions (monsters, arcana) that aren't attached to its card yet, in
 * the place's order. Entries that no longer exist are left out.
 */
export function attachSuggestions(place: Entry | undefined, attached: string[], exists: (id: string) => boolean): string[] {
  if (!place || !isTabled(place)) return []
  return place.links.filter((id) => !attached.includes(id) && exists(id))
}

/** One table's picks changed (picks kept on the copy: a board card or a library copy). */
export function withPicks(picks: Record<string, string[]> | undefined, tableId: string, ids: string[]): Record<string, string[]> {
  const next = { ...(picks ?? {}) }
  if (ids.length) next[tableId] = ids
  else delete next[tableId]
  return next
}
