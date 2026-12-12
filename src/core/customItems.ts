// Gear written on a write-in line, with its tags (GEAR.md 3a, decided 2026-12-06): so a hand-written
// spear counts like a book item: a weapon with its +damage and piercing, its ○ to tick, its load.
// Stored with the character, next to the name already written on the line:
//   "<line>:text"  the name (as before)
//   "<line>:tags"  the tags, in English, as the book writes them ("close", "+1 damage", "x piercing", own words)
//   "<line>:uses"  the ○ to tick: "3" (uses), "ammo" (low ammo / all out) or "prosperity" (4+Prosperity uses)
//   "<line>:load"  the load, only on a line without a printed one (a playbook's own special possession)
// where <line> is the choice's reference plus the option ("playbook/the-heavy#special-possessions/write-in").
// The ticks of its ○ go to "<entry>#<choice>/<option>/uses".
import type { Block, BlockValue, ChoiceBlock, ChoiceOption, Entry, LocalizedText, TrackBlock } from './model'

type Values = Record<string, BlockValue>

/** A tag the editor offers as a chip, in the book's English and German. */
export type KnownTag = { en: string; de: string; range?: boolean }

/** Range tags first (Book I p. 21), then the other tags the books put on gear. */
export const knownTags: KnownTag[] = [
  { en: 'hand', de: 'Hand', range: true },
  { en: 'close', de: 'nah', range: true },
  { en: 'reach', de: 'Reichweite', range: true },
  { en: 'near', de: 'kurz', range: true },
  { en: 'far', de: 'fern', range: true },
  { en: 'thrown', de: 'Wurfwaffe', range: true },
  { en: 'area', de: 'Fläche' },
  { en: 'forceful', de: 'wuchtig' },
  { en: 'messy', de: 'blutig' },
  { en: 'grabby', de: 'packend' },
  { en: 'reload', de: 'nachladen' },
  { en: 'dangerous', de: 'gefährlich' },
  { en: 'cumbersome', de: 'sperrig' },
  { en: 'awkward', de: 'unhandlich' },
  { en: 'crude', de: 'roh' },
]
export const damageTags = ['+1 damage', '+2 damage', '+1d4 damage']
export const piercingTags = ['1 piercing', '2 piercing', '3 piercing', 'x piercing']

export type CustomItem = {
  name: string
  tags: string[]
  /** "3", "ammo", "prosperity", or none. */
  uses?: string
  /** Only where the line prints none. */
  load?: number
}

const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

/** Where a line's item is kept (without the ":text" etc.). */
export const lineReference = (choiceReference: string, optionId: string) => `${choiceReference}/${optionId}`

/** A write-in line (___) meant for gear: the Inventory's ◇ and small lines, a playbook's own possession, the Crew's. */
export function isGearLine(block: ChoiceBlock, option: ChoiceOption): boolean {
  if (!option.blank || option.label.en.trim() !== '___') return false
  return !!option.load || block.id === 'other-small-items' || block.id === 'special-possessions' || block.id === 'follower-gear'
}

/** The line has no load printed: the player says it (a playbook's own special possession, a follower's gear). */
export const loadIsFree = (block: ChoiceBlock, option: ChoiceOption) => !option.load && (block.id === 'special-possessions' || block.id === 'follower-gear')
/** A small item line: no load. */
export const isSmallLine = (block: ChoiceBlock) => block.id === 'other-small-items'

/** What is written on a line: undefined when nothing is. */
export function customItemOf(values: Values, line: string): CustomItem | undefined {
  const name = values[`${line}:text`]
  const tags = values[`${line}:tags`]
  const uses = values[`${line}:uses`]
  const load = values[`${line}:load`]
  const item: CustomItem = {
    name: typeof name === 'string' ? name : '',
    tags: Array.isArray(tags) ? tags : [],
    ...(typeof uses === 'string' && uses ? { uses } : {}),
    ...(typeof load === 'number' ? { load } : {}),
  }
  return item.name || item.tags.length || item.uses ? item : undefined
}

/** The values to store for an item on a line (undefined clears one). */
export function customItemChanges(line: string, item: CustomItem | undefined, freeLoad: boolean): [string, BlockValue | undefined][] {
  return [
    [`${line}:text`, item?.name.trim() || undefined],
    [`${line}:tags`, item?.tags.length ? item.tags : undefined],
    [`${line}:uses`, item?.uses || undefined],
    [`${line}:load`, freeLoad && item?.load !== undefined ? item.load : undefined],
  ]
}

/** A tag in the book's German, for chips and the printed tags. */
export const germanTag = (tag: string) => {
  const known = knownTags.find((k) => k.en === tag)
  if (known) return known.de
  return tag.replace(/\bdamage\b/, 'Schaden').replace(/\bpiercing\b/, 'durchdringend')
}
const usesText = (uses: string | undefined, de: boolean) => {
  if (!uses) return []
  if (uses === 'ammo') return [de ? '○ Munition knapp, ○ aufgebraucht' : '○ low ammo, ○ all out']
  if (uses === 'prosperity') return [de ? '4+Wohlstand Anwendungen' : '4+Prosperity uses']
  return [`${'○'.repeat(Number(uses) || 0)} ${de ? 'Anwendungen' : 'uses'}`]
}

/** Its tags as the book would print them: "(close, thrown, +1 damage, ○○○ uses)". */
export function detailsOf(item: CustomItem): LocalizedText | undefined {
  const ranged = (tag: string) => (knownTags.some((k) => k.en === tag) ? `<i>${tag}</i>` : tag)
  const en = [...item.tags.map(ranged), ...usesText(item.uses, false)]
  if (!en.length) return undefined
  const de = [...item.tags.map((tag) => (knownTags.some((k) => k.en === tag) ? `<i>${germanTag(tag)}</i>` : germanTag(tag))), ...usesText(item.uses, true)]
  return { en: `(${en.join(', ')})`, de: `(${de.join(', ')})` }
}

/** Its ○ to tick, as a track kept under the line. */
export function usesTrackOf(item: CustomItem, blockId: string, optionId: string): TrackBlock | undefined {
  if (!item.uses) return undefined
  const id = `${blockId}/${optionId}/uses`
  if (item.uses === 'ammo') return { id, type: 'track', label: { en: 'Ammo', de: 'Munition' }, style: 'boxes', maximum: 2 }
  if (item.uses === 'prosperity') return { id, type: 'track', label: { en: 'Uses', de: 'Anwendungen' }, style: 'boxes', maximum: 6, prosperityUses: { base: 4 } }
  const count = Number(item.uses)
  return count > 0 ? { id, type: 'track', label: { en: 'Uses', de: 'Anwendungen' }, style: 'boxes', maximum: count } : undefined
}

/** Tags and ○ read back out of a book item's printed tags, to fill the editor from it. */
export function tagsFromDetails(details: string | undefined): Pick<CustomItem, 'tags' | 'uses'> {
  const text = plain(details)
  const inside = [...text.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(', ')
  const tags: string[] = []
  let uses: string | undefined
  if (/low ammo|all out/i.test(inside)) uses = 'ammo'
  else if (/\d+\s*\+\s*Prosperity uses/i.test(inside)) uses = 'prosperity'
  else {
    const circles = (inside.match(/○/g) ?? []).length
    if (circles && /uses|hours/i.test(inside)) uses = String(circles)
  }
  for (const raw of inside.split(/[,;]/)) {
    const part = raw.replace(/○/g, '').trim()
    if (!part || /low ammo|all out|plenty left|\buses\b|\bhours\b/i.test(part)) continue
    tags.push(part)
  }
  return { tags, ...(uses ? { uses } : {}) }
}

/** One piece of gear from the books, to start an item from. */
export type GearTemplate = { key: string; name: LocalizedText; from: LocalizedText; load: number; small: boolean; tags: string[]; uses?: string }

/** The name of a thing without its material and tags: "<b>Spear</b>, iron (close …)" → "Spear, iron". */
const nameOf = (label: string) => plain(label).replace(/\s*\(.*$/, '').trim()

/** The books' gear: the Inventory's items, every playbook's special possessions, the Crew's gear. */
export function gearCatalog(entries: Entry[]): GearTemplate[] {
  const out: GearTemplate[] = []
  const seen = new Set<string>()
  const add = (template: GearTemplate) => {
    const key = `${template.name.en.toLowerCase()}|${template.tags.join(',')}`
    if (seen.has(key) || !template.name.en) return
    seen.add(key)
    out.push(template)
  }
  for (const entry of entries) {
    if (entry.kind === 'item') {
      const box = entry.blocks.find((b) => b.type === 'item')
      if (box?.type !== 'item') continue
      // An artifact or treasure (2026-12-12) says the chapter it is found in.
      const chapter = entry.tags.some((tag) => tag.startsWith('found/')) ? entries.find((e) => e.id === entry.links[0]) : undefined
      add({ key: entry.id, name: entry.name, from: entry.source.type === 'custom' ? entry.name : (chapter?.name ?? { en: 'Inventory', de: 'Inventar' }), load: box.load, small: !!box.small, ...tagsFromDetails(box.details?.en) })
      continue
    }
    if (entry.kind !== 'playbook' && entry.kind !== 'insert') continue
    const visit = (blocks: Block[] | undefined) => {
      for (const block of blocks ?? []) {
        if (block.type !== 'choice') continue
        for (const option of block.options) {
          if (option.load && !option.blank) {
            const first = option.details?.[0]
            const details = `${option.label.en} ${first?.type === 'text' ? first.text.en : ''}`
            const name: LocalizedText = { en: nameOf(option.label.en), ...(option.label.de ? { de: nameOf(option.label.de) } : {}) }
            add({ key: `${entry.id}#${block.id}/${option.id}`, name, from: entry.name, load: option.load, small: false, ...tagsFromDetails(details) })
          }
          visit(option.details)
        }
      }
    }
    visit(entry.blocks)
  }
  return out
}

/** The catalog's gear whose name has these words, best first (name starts with them). */
export function searchGear(catalog: GearTemplate[], query: string, language: 'en' | 'de'): GearTemplate[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const nameIn = (t: GearTemplate) => (language === 'de' ? (t.name.de ?? t.name.en) : t.name.en).toLowerCase()
  const hits = catalog.filter((t) => words.every((w) => nameIn(t).includes(w) || t.name.en.toLowerCase().includes(w)))
  return hits.sort((a, b) => Number(!nameIn(a).startsWith(words[0])) - Number(!nameIn(b).startsWith(words[0])) || nameIn(a).localeCompare(nameIn(b)))
}
