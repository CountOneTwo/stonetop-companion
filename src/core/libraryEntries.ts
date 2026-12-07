// Your library: custom entries made from a template or copied from a book entry, edited block by block,
// and passed on as a file (step 5.4, GEAR.md 3, DATA_MODEL.md 4). Decided 2026-12-06 (the user):
//   - templates for an item, a minor or major arcanum and a move; "Copy and change" on any book entry;
//   - a block editor (text, headings, boxes, tracks, item tags, a roll's stats and results; any block can
//     be marked hidden for the GM);
//   - a text is written once and shows in both languages until a translation is added.
// A custom entry has the same structure as a book entry of its kind, `source: { type: 'custom' }`,
// and an id "<kind>/custom-<uuid>" (as the item editor's "Keep in my library" already makes).
import { newId, nowText } from './ids'
import { bookGearFromId } from './bookGear'
import type { Block, BlockValue, Character, Entry, EntryKind, LocalizedText, StatKey, TrackBlock } from './model'
import { damageTags, detailsOf, germanTag, knownTags, piercingTags, tagsFromDetails } from './customItems'

/** What "+ New" offers. */
export type TemplateKind = 'item' | 'minor-arcanum' | 'major-arcanum' | 'move'
export const templateKinds: TemplateKind[] = ['item', 'minor-arcanum', 'major-arcanum', 'move']

const kindOf: Record<TemplateKind, EntryKind> = { item: 'item', 'minor-arcanum': 'arcanum', 'major-arcanum': 'arcanum', move: 'move' }

/** A new custom id for an entry of this kind. */
export const customId = (kind: EntryKind) => `${kind}/custom-${newId()}`

/** The same text in both languages until translated: only `en` is set. */
const one = (text: string): LocalizedText => ({ en: text })

/**
 * A new entry from its kind's template: the blocks that kind normally has, with placeholder words to
 * overwrite. `name` and the placeholders are in the language the app is set to.
 */
export function newFromTemplate(template: TemplateKind, name: string, words: TemplateWords): Entry {
  const kind = kindOf[template]
  const base = { id: customId(kind), kind, source: { type: 'custom' as const }, name: one(name), links: [] }
  if (template === 'item') {
    return { ...base, tags: ['inventory-item'], blocks: [{ id: 'item', type: 'item', load: 1, details: one('') }, { id: 'text', type: 'text', style: 'paragraph', text: one(words.description) }] }
  }
  if (template === 'move') {
    return {
      ...base,
      tags: [],
      blocks: [
        { id: 'taken', type: 'checkbox', label: one(name) },
        { id: 'text-1', type: 'text', style: 'paragraph', text: one(words.trigger) },
        { id: 'roll', type: 'roll', stats: ['STR'] },
        { id: 'results', type: 'results', strongHit: one(words.strongHit), weakHit: one(words.weakHit), miss: one(words.miss) },
      ],
    }
  }
  if (template === 'minor-arcanum') {
    // The unknown side (what it looks like, how to unlock it), then the true side, hidden.
    return {
      ...base,
      tags: ['minor-arcanum'],
      blocks: [
        { id: 'heading/unknown', type: 'text', style: 'heading', text: one(words.looksLike) },
        { id: 'item', type: 'item', load: 1, details: one(words.magical) },
        { id: 'text', type: 'text', style: 'paragraph', text: one(words.description) },
        { id: 'text-2', type: 'text', style: 'paragraph', text: one(words.toUnlock) },
        { id: 'unlock-1', type: 'checkbox', label: one(words.step) },
        { id: 'unlock-2', type: 'checkbox', label: one(words.step) },
        { id: 'heading/true-name', type: 'text', style: 'heading', text: one(name), hidden: true },
        { id: 'text-3', type: 'text', style: 'paragraph', text: one(words.power), hidden: true },
      ],
    }
  }
  // A major arcanum: its front (what it does, MARK boxes), then its mysteries and consequences, hidden.
  return {
    ...base,
    tags: ['major-arcanum'],
    blocks: [
      { id: 'item', type: 'item', load: 1, details: one(words.magical) },
      { id: 'text', type: 'text', style: 'paragraph', text: one(words.description) },
      { id: 'text-2', type: 'text', style: 'paragraph', text: one(words.power) },
      { id: 'marks', type: 'track', label: { en: 'Marks', de: 'Male' }, style: 'boxes', shape: 'circle', maximum: 4 },
      { id: 'text-3', type: 'text', style: 'paragraph', text: one(words.lastMark) },
      { id: 'heading/mysteries', type: 'text', style: 'heading', text: one(words.mysteries), hidden: true },
      { id: 'text-4', type: 'text', style: 'paragraph', text: one(words.power), hidden: true },
      { id: 'heading/consequences', type: 'text', style: 'heading', text: { en: 'Consequences', de: 'Konsequenzen' }, hidden: true },
      { id: 'consequence-1', type: 'checkbox', label: one(words.consequence), hidden: true },
    ],
  }
}

/** The placeholder words of the templates, in the app's language (from the interface texts). */
export type TemplateWords = {
  description: string
  trigger: string
  strongHit: string
  weakHit: string
  miss: string
  looksLike: string
  magical: string
  toUnlock: string
  step: string
  power: string
  lastMark: string
  mysteries: string
  consequence: string
}

/** "Copy and change": a custom copy of any entry, to edit (the book entry stays as it is). */
export function copyEntry(entry: Entry): Entry {
  // Entries are plain data; a JSON copy also works on a screen's reactive (proxied) entry.
  const copy: Entry = JSON.parse(JSON.stringify(entry))
  // The book gear's "From: The Heavy" line is about the book, not the copy.
  return { ...copy, id: customId(entry.kind), source: { type: 'custom' }, blocks: copy.blocks.filter((b) => b.id !== bookGearFromId) }
}

// --- Editing, block by block ---------------------------------------------------------------------

/** The block types the editor can change; the others are kept as copied. */
export const editableTypes = new Set<Block['type']>(['text', 'checkbox', 'track', 'item', 'roll', 'results', 'trigger', 'fill-in'])

/** What "+ add" offers in the editor. */
export type NewBlock = 'paragraph' | 'heading' | 'bullet' | 'checkbox' | 'track' | 'item' | 'roll'

/** A block id not used in the entry yet. */
export function freeBlockId(entry: Entry, base: string): string {
  const used = new Set(entry.blocks.map((b) => b.id))
  let id = base
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`
  return id
}

/** A new block to add at the end (a roll comes with its results). */
export function newBlocks(entry: Entry, what: NewBlock, words: { text: string; box: string; track: string }): Block[] {
  if (what === 'paragraph' || what === 'heading' || what === 'bullet') return [{ id: freeBlockId(entry, what === 'heading' ? 'heading/new' : 'text'), type: 'text', style: what, text: one(words.text) }]
  if (what === 'checkbox') return [{ id: freeBlockId(entry, 'box'), type: 'checkbox', label: one(words.box) }]
  if (what === 'track') return [{ id: freeBlockId(entry, 'track'), type: 'track', label: one(words.track), style: 'boxes', maximum: 3, ...(entry.kind === 'arcanum' ? { shape: 'circle' as const } : {}) }]
  if (what === 'item') return [{ id: freeBlockId(entry, 'item'), type: 'item', load: 1, details: one('') }]
  return [
    { id: freeBlockId(entry, 'roll'), type: 'roll', stats: ['STR'] },
    { id: freeBlockId(entry, 'results'), type: 'results', strongHit: one(''), weakHit: one(''), miss: one('') },
  ]
}

/** Moves a block one place up (-1) or down (+1). */
export function moveBlock(blocks: Block[], index: number, by: -1 | 1): Block[] {
  const to = index + by
  if (to < 0 || to >= blocks.length) return blocks
  const out = [...blocks]
  ;[out[index], out[to]] = [out[to], out[index]]
  return out
}

/**
 * Writes a text. With `translating` off, a text is one text for both languages: the English slot holds
 * it and a German one is dropped (decided 2026-12-06: written once, shown in both). With it on, each
 * language is written on its own.
 */
export function writeText(text: LocalizedText | undefined, value: string, language: 'en' | 'de', translating: boolean): LocalizedText {
  if (!translating) return { en: value }
  if (language === 'de') return { en: text?.en ?? value, de: value }
  return { en: value, ...(text?.de !== undefined ? { de: text.de } : {}) }
}

/** Whether an entry already has its own German anywhere (then the editor shows both languages). */
export function hasTranslation(entry: Entry): boolean {
  return JSON.stringify(entry).includes('"de":')
}

export const allStats: StatKey[] = ['STR', 'DEX', 'INT', 'WIS', 'CON', 'CHA']

// --- Files ---------------------------------------------------------------------------------------

export const libraryFileFormat = 'stonetop-companion/library'
export const libraryFileVersion = 1

export type LibraryFile = {
  format: typeof libraryFileFormat
  version: number
  exportedAt: string
  entries: Entry[]
  /** One entry given to a player (step 6.6), and whether its hidden parts were revealed first. */
  given?: true
  revealed?: boolean
}

/** The file's text for some custom entries (an arcanum for a player, or the whole library). */
export function makeLibraryFile(entries: Entry[]): string {
  const file: LibraryFile = { format: libraryFileFormat, version: libraryFileVersion, exportedAt: nowText(), entries }
  return `${JSON.stringify(file, null, 2)}\n`
}

export class LibraryFileError extends Error {
  constructor(readonly reason: 'not-json' | 'not-a-library-file' | 'newer-version' | 'damaged') {
    super(reason)
  }
}

/** A custom entry as a file may hold it. */
export function isCustomEntry(value: unknown): value is Entry {
  const e = value as Entry
  return (
    typeof e === 'object' && e !== null && typeof e.id === 'string' && typeof e.kind === 'string' &&
    e.source?.type === 'custom' && typeof e.name?.en === 'string' && Array.isArray(e.blocks) && Array.isArray(e.tags)
  )
}

/** A book entry in a file a GM gave (step 6.6): the book data is on every device, so only its id counts. */
const isGivenBookEntry = (value: unknown) => {
  const e = value as Entry
  return typeof e === 'object' && e !== null && typeof e.id === 'string' && typeof e.kind === 'string' && e.source?.type === 'book'
}

/** Reads a library file; throws a LibraryFileError when it isn't one this app can read. */
export function readLibraryFile(text: string): Entry[] {
  return readLibraryFileInfo(text).entries
}

/**
 * Reads a library file with what it says about itself: whether it is one entry given to a player, and
 * whether its hidden parts were revealed. A given file may hold a book entry (an arcanum to carry).
 */
export function readLibraryFileInfo(text: string): { entries: Entry[]; given: boolean; revealed: boolean } {
  let data: Partial<LibraryFile>
  try {
    data = JSON.parse(text)
  } catch {
    throw new LibraryFileError('not-json')
  }
  if (data?.format !== libraryFileFormat) throw new LibraryFileError('not-a-library-file')
  if (typeof data.version !== 'number' || data.version > libraryFileVersion) throw new LibraryFileError('newer-version')
  const given = data.given === true
  if (!Array.isArray(data.entries) || !data.entries.every((e) => isCustomEntry(e) || (given && isGivenBookEntry(e)))) throw new LibraryFileError('damaged')
  return { entries: data.entries, given, revealed: data.revealed === true }
}

/** Which of the incoming entries are new, which differ from the one here (to ask), which are the same. */
export function sortIncoming(incoming: Entry[], here: (id: string) => Entry | undefined): { added: Entry[]; changed: Entry[]; same: Entry[] } {
  const out = { added: [] as Entry[], changed: [] as Entry[], same: [] as Entry[] }
  for (const entry of incoming) {
    const existing = here(entry.id)
    if (!existing) out.added.push(entry)
    else if (JSON.stringify(existing) === JSON.stringify(entry)) out.same.push(entry)
    else out.changed.push(entry)
  }
  return out
}

/**
 * The custom entries characters use (their playbook, inserts, carried items and arcana, anything a
 * value is kept for), so a character file can take them along to another device.
 */
export function customEntriesUsed(characters: Character[], entryOf: (id: string) => Entry | undefined): Entry[] {
  const ids = new Set<string>()
  for (const c of characters) {
    ids.add(c.playbookId)
    for (const id of c.insertIds) ids.add(id)
    for (const item of c.inventory) ids.add(item.entryId)
    for (const reference of Object.keys(c.values as Record<string, BlockValue>)) ids.add(reference.split('#')[0])
  }
  return [...ids].map(entryOf).filter((e): e is Entry => e?.source.type === 'custom')
}

// --- An item's tags, for the tag chips ------------------------------------------------------------

/**
 * An item block's printed tags taken apart for the editor's chips (decided 2026-12-06, the user: chips
 * like the Gear tab's item editor): the words before the brackets ("iron", "~25 ft"), the tags in
 * English, the ○ to tick, and the German of own tags ("lasts ~1 hour" → "hält ~1 Stunde"), in order.
 */
export type ItemParts = { before?: LocalizedText; tags: string[]; uses: string; ownDe: string[] }

const offeredTags = [...knownTags.map((k) => k.en), ...damageTags, ...piercingTags]
/** The German words of ○ to tick ("Munition knapp", "aufgebraucht"): not own tags. */
const germanUses = /munition|aufgebraucht|\bleer\b|anwendungen|stunden/i
const beforeBrackets = (text: string) => (text.includes('(') ? text.slice(0, text.indexOf('(')) : text).trim()

export function itemParts(details: LocalizedText | undefined): ItemParts {
  const en = details?.en ?? ''
  const { tags, uses } = tagsFromDetails(en)
  const germanOffered = new Set(offeredTags.map(germanTag))
  const ownDe = details?.de ? tagsFromDetails(details.de).tags.filter((tag) => !germanOffered.has(tag) && !germanUses.test(tag)) : []
  const beforeEn = beforeBrackets(en)
  const beforeDe = details?.de !== undefined ? beforeBrackets(details.de) : undefined
  const before = beforeEn ? { en: beforeEn, ...(beforeDe && beforeDe !== beforeEn ? { de: beforeDe } : {}) } : undefined
  return { ...(before ? { before } : {}), tags, uses: uses ?? '', ownDe }
}

/** The printed tags again, in both languages (known tags in the book's German; own ones as given). */
export function itemDetails(parts: ItemParts, translating: boolean): LocalizedText | undefined {
  const own = parts.tags.filter((tag) => !offeredTags.includes(tag))
  const german = new Map(translating ? own.map((tag, i) => [tag, parts.ownDe[i] ?? tag] as const) : [])
  const uses = parts.uses || undefined
  const tagsEn = detailsOf({ name: '', tags: parts.tags, uses })?.en
  const tagsDe = detailsOf({ name: '', tags: parts.tags.map((tag) => german.get(tag) ?? tag), uses })?.de
  const en = [parts.before?.en, tagsEn].filter(Boolean).join(' ')
  if (!en) return undefined
  const de = [parts.before?.de ?? parts.before?.en, tagsDe].filter(Boolean).join(' ')
  return de === en ? { en } : { en, de }
}

/** The ○ to tick that go with an item's uses ("3", "ammo", "prosperity"), as the book's items have them. */
export function usesTrack(id: string, uses: string): TrackBlock | undefined {
  if (uses === 'ammo') return { id, type: 'track', label: { en: 'Ammo', de: 'Munition' }, style: 'boxes', maximum: 2 }
  if (uses === 'prosperity') return { id, type: 'track', label: { en: 'Uses', de: 'Anwendungen' }, style: 'boxes', maximum: 6, prosperityUses: { base: 4 } }
  const count = Number(uses)
  return count > 0 ? { id, type: 'track', label: { en: 'Uses', de: 'Anwendungen' }, style: 'boxes', maximum: count } : undefined
}

// --- Category: picked, not typed as tags ------------------------------------------------------------

/**
 * What kind of item or arcanum an entry is (decided 2026-12-06, the user: a choice instead of typing
 * "inventory-item" or "minor-arcanum"). Kept as the tags the app reads; other tags stay as they are.
 */
export type Category = 'gear' | 'small' | 'minor' | 'major'

const categoryTags: Record<Category, string> = { gear: 'inventory-item', small: 'small-item', minor: 'minor-arcanum', major: 'major-arcanum' }
const allCategoryTags = new Set([...Object.values(categoryTags), 'special-possession'])

/** The categories an entry of this kind can be (none for a move). */
export const categoriesOf = (kind: EntryKind): Category[] => (kind === 'item' ? ['gear', 'small'] : kind === 'arcanum' ? ['minor', 'major'] : [])

/** Its category: an item is gear unless it is small, an arcanum minor unless it is major. */
export function categoryOf(entry: Entry): Category | undefined {
  if (entry.kind === 'item') return entry.tags.includes('small-item') || entry.blocks.some((b) => b.type === 'item' && b.small) ? 'small' : 'gear'
  if (entry.kind === 'arcanum') return entry.tags.includes('major-arcanum') ? 'major' : 'minor'
  return undefined
}

/** The entry in another category; a small item has no load (its item block says small). */
export function withCategory(entry: Entry, category: Category): Entry {
  const tags = [...entry.tags.filter((tag) => !allCategoryTags.has(tag)), categoryTags[category]]
  if (entry.kind !== 'item') return { ...entry, tags }
  let first = true
  const blocks = entry.blocks.map((block) => {
    if (block.type !== 'item' || !first) return block
    first = false
    if (category === 'small') return { ...block, small: true, load: 0 }
    const { small: _small, ...rest } = block
    return { ...rest, load: rest.load || 1 }
  })
  return { ...entry, tags, blocks }
}
