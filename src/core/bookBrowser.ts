// The books, browsed (2026-12-12, the user): every book entry from the start page, by category and A–Z.
// Spoilers for players (decided 2026-12-12): the parts the books mark GM-only (hidden blocks) and the
// major arcana (with the arcanum moves, which tell what an arcanum does). With "Show GM content" off
// they sit behind a spoiler warning; on, everything is open. The named artifacts found in Book II's
// chapters too (2026-12-12); their treasures are open.
import { isMajorArcanum, shownName } from './arcana'
import { textIn, type Entry, type LocalizedText } from './model'
import { placeGroups, loreGroups } from './places'

/** A heading over some entries: a text key, or an entry's own name (a playbook, an insert, a region). */
export type BrowserTitle = { textKey: string } | { name: LocalizedText }
export type BrowserGroup = { title?: BrowserTitle; entries: Entry[] }
export type BrowserSection = { id: string; titleKey: string; groups: BrowserGroup[] }

const moveGroups = ['basic-move', 'special-move', 'expedition-move', 'homefront-move', 'follower-move'] as const
const gmMoveGroups = ['gm-move', 'exploration-gm-move', 'homefront-gm-move', 'threat-move'] as const

/** A major arcanum or an arcanum's move: behind a spoiler warning for players. */
export const isPlayerSpoiler = (entry: Entry): boolean => isMajorArcanum(entry) || (entry.kind === 'move' && entry.tags.includes('arcanum-move')) || (entry.kind === 'item' && entry.tags.includes('artifact'))
/** Has parts the books mark for the GM only (a place's secrets, an arcanum's hidden side). */
export const hasGmParts = (entry: Entry): boolean => entry.blocks.some((b) => b.hidden)

/** The name to list an entry under: for players an arcanum goes by the name it has before it is found out. */
export function browserName(entry: Entry, gm: boolean, lang: 'en' | 'de'): string {
  return textIn(entry.kind === 'arcanum' && !gm ? shownName(entry, false) : entry.name, lang)
}

/** Every book entry in its section and group, each group A–Z. Empty groups and sections are left out. */
export function browserSections(all: Entry[], gm: boolean, lang: 'en' | 'de', entryOf: (id: string) => Entry | undefined): BrowserSection[] {
  const book = all.filter((e) => e.source.type === 'book')
  const name = (e: Entry) => browserName(e, gm, lang)
  const az = (entries: Entry[]) => [...entries].sort((a, b) => name(a).localeCompare(name(b), lang))
  const tagged = (kind: Entry['kind'], tag: string) => book.filter((e) => e.kind === kind && e.tags.includes(tag))
  const used = new Set<string>()
  const take = (entries: Entry[]) => {
    entries.forEach((e) => used.add(e.id))
    return entries
  }
  // "Other" sorts last.
  const titleText = (title: BrowserTitle) => ('name' in title ? textIn(title.name, lang) : '\uffff')
  /** Moves grouped by the entry they belong to ("the-fox" → The Fox), named after it. */
  const byOwner = (moves: Entry[], ownerId: (tag: string) => string, skip: string[]) => {
    const groups = new Map<string, Entry[]>()
    for (const move of moves) {
      const owner = move.tags.find((tag) => !skip.includes(tag) && entryOf(ownerId(tag))) ?? ''
      groups.set(owner, [...(groups.get(owner) ?? []), move])
    }
    return [...groups.entries()]
      .map(([tag, entries]) => {
        const owner = tag ? entryOf(ownerId(tag)) : undefined
        const title: BrowserTitle = owner ? { name: owner.name } : { textKey: 'books.other' }
        return { title, entries: az(entries) }
      })
      .sort((a, b) => titleText(a.title).localeCompare(titleText(b.title), lang))
  }

  const sections: BrowserSection[] = [
    { id: 'playbooks', titleKey: 'books.playbooks', groups: [{ entries: az(take(book.filter((e) => e.kind === 'playbook'))) }] },
    { id: 'moves', titleKey: 'books.moves', groups: moveGroups.map((g) => ({ title: { textKey: `moves.group.${g}` }, entries: az(take(tagged('move', g))) })) },
    { id: 'playbook-moves', titleKey: 'books.playbookMoves', groups: byOwner(take(tagged('move', 'playbook-move')), (tag) => `playbook/${tag}`, ['playbook-move']) },
    {
      id: 'inserts',
      titleKey: 'books.inserts',
      groups: [{ entries: az(take(book.filter((e) => e.kind === 'insert'))) }, ...byOwner(take(tagged('move', 'insert-move')), (tag) => `insert/${tag}`, ['insert-move'])],
    },
    { id: 'gear', titleKey: 'books.gear', groups: [{ title: { textKey: 'books.inventoryItems' }, entries: az(take(tagged('item', 'inventory-item'))) }, { title: { textKey: 'books.smallItems' }, entries: az(take(tagged('item', 'small-item'))) }] },
    {
      id: 'arcana',
      titleKey: 'books.arcana',
      groups: [
        { title: { textKey: 'books.minorArcana' }, entries: az(take(tagged('arcanum', 'minor-arcanum'))) },
        { title: { textKey: 'books.majorArcana' }, entries: az(take(tagged('arcanum', 'major-arcanum'))) },
        { title: { textKey: 'books.arcanumMoves' }, entries: az(take(tagged('move', 'arcanum-move'))) },
      ],
    },
    {
      // Artifacts and treasures (2026-12-12), by the chapter they are found in, the chapters A–Z.
      id: 'found',
      titleKey: 'books.found',
      groups: (() => {
        const found = take(book.filter((e) => e.kind === 'item' && (e.tags.includes('artifact') || e.tags.includes('treasure'))))
        const byChapter = new Map<string, Entry[]>()
        for (const e of found) byChapter.set(e.links[0] ?? '', [...(byChapter.get(e.links[0] ?? '') ?? []), e])
        return [...byChapter.entries()]
          .map(([id, entries]) => ({ title: entryOf(id) ? ({ name: entryOf(id)!.name } as BrowserTitle) : ({ textKey: 'books.other' } as BrowserTitle), entries: az(entries) }))
          .sort((a, b) => titleText(a.title).localeCompare(titleText(b.title), lang))
      })(),
    },
    { id: 'monsters', titleKey: 'books.monsters', groups: [{ entries: az(take(book.filter((e) => e.kind === 'monster'))) }] },
    {
      id: 'places',
      titleKey: 'books.places',
      groups: placeGroups(take(book.filter((e) => e.kind === 'place')), name).map((g) => (g.region ? { title: { name: g.region.name }, entries: g.places } : { entries: g.places })),
    },
    { id: 'lore', titleKey: 'books.lore', groups: loreGroups(take(book.filter((e) => e.kind === 'lore'))).map((g) => ({ title: { textKey: `lore.group.${g.group}` }, entries: az(g.entries) })) },
    {
      id: 'gm',
      titleKey: 'books.gmSection',
      groups: [
        { title: { textKey: 'books.principles' }, entries: az(take(book.filter((e) => e.kind === 'principle'))) },
        ...gmMoveGroups.map((g) => ({ title: { textKey: `books.${g}` }, entries: az(take(tagged('move', g))) })),
      ],
    },
  ]
  const rest = book.filter((e) => !used.has(e.id) && e.kind !== 'note')
  if (rest.length) sections.push({ id: 'other', titleKey: 'books.other', groups: [{ entries: az(rest) }] })
  return sections.map((s) => ({ ...s, groups: s.groups.filter((g) => g.entries.length) })).filter((s) => s.groups.length)
}
