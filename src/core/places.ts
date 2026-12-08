// Places (step 8.6, decided 2026-12-07, the user; GM_SCREEN.md 4b): the regions and sites of Book II as
// entries of kind `place`, and the GM's own locations. A place's pick-or-roll lists ("1d12 terrain")
// work like the monster tables: chips to pick, 🎲 to roll, kept on your copy (a board card or a library
// copy). The GM-only sections are hidden blocks (Give to player leaves them out unless revealed). The
// monsters and arcana a place mentions are its links: offered as one-tap attachments on a board card.
import type { Entry, LocalizedText, TextBlock } from './model'
import { customId } from './libraryEntries'
import { covers, type MonsterOption, type MonsterTable } from './monsterOptions'

export const isPlace = (entry: Entry | undefined): boolean => entry?.kind === 'place'
export const isRegion = (entry: Entry): boolean => entry.tags.includes('place/region')

/** The region a site lies in (its id), if any. */
export const regionOf = (entry: Entry): string | undefined => {
  const tag = entry.tags.find((t) => t.startsWith('place-region/'))
  return tag ? `place/${tag.slice('place-region/'.length)}` : undefined
}

const headingId = /^table-(\d+)$/
const dieOf = (text: string) => Number(/^\s*(?:<[^>]+>)*\s*\d*d(\d+)\b/.exec(text)?.[1]) || 0
const rollOf = (text: string) => /^\s*(?:<[^>]+>)*\s*(\d+)(?:\s*[-–]\s*(\d+))?\s/.exec(text)

/**
 * A place's pick-or-roll tables, read from its blocks: the heading `table-N` ("1d12 terrain"), its rows
 * `table-N-row-K` ("8-9 Steep slope…"). One pick each (the book: "pick 1 or combine 2, or roll"; a second
 * is a tap away by rolling again). Rows the die can't roll are left out.
 */
export function placeTables(entry: Entry): MonsterTable[] {
  if (entry.kind !== 'place') return []
  const tables: MonsterTable[] = []
  for (const block of entry.blocks) {
    const n = headingId.exec(block.id)?.[1]
    if (!n || block.type !== 'text') continue
    const die = dieOf(block.text.en)
    const options: MonsterOption[] = entry.blocks
      .filter((b): b is TextBlock => b.type === 'text' && b.id.startsWith(`table-${n}-row-`))
      .flatMap((row) => {
        const m = rollOf(row.text.en)
        return m ? [{ id: row.id, roll: m[2] ? `${m[1]}-${m[2]}` : m[1], blocks: [row.id] }] : []
      })
    if (die && options.length) tables.push({ id: block.id, heading: block.id, die, pick: 1, options })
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
  if (!place || place.kind !== 'place') return []
  return place.links.filter((id) => !attached.includes(id) && exists(id))
}

/** One table's picks changed (picks kept on the copy: a board card or a library copy). */
export function withPicks(picks: Record<string, string[]> | undefined, tableId: string, ids: string[]): Record<string, string[]> {
  const next = { ...(picks ?? {}) }
  if (ids.length) next[tableId] = ids
  else delete next[tableId]
  return next
}
