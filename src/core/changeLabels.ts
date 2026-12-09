// Short names for merged changes, for the notices after a merge (Phase 11.2): "HP 14 → 9",
// "Steading: Fortunes +1 → +2". No saving here.
import type { Block, Entry, LocalizedText } from './model'
import { pathSegments } from './merge'

type EntryOf = (id: string) => Entry | undefined
type Language = 'en' | 'de'

const text = (value: LocalizedText | undefined, language: Language): string => (value ? (value[language] ?? value.en ?? '') : '')

/** A block by id anywhere in an entry (also inside choices' options). */
function findBlock(blocks: Block[] | undefined, id: string): Block | undefined {
  for (const block of blocks ?? []) {
    if (block.id === id) return block
    const nested = block as unknown as { options?: { blocks?: Block[] }[]; blocks?: Block[] }
    const inner = findBlock(nested.blocks, id) ?? nested.options?.map((o) => findBlock(o.blocks, id)).find(Boolean)
    if (inner) return inner
  }
  return undefined
}

const shortNames: Record<string, Record<Language, string>> = {
  hp: { en: 'HP', de: 'HP' },
  xp: { en: 'XP', de: 'EP' },
  armor: { en: 'Armor', de: 'Rüstung' },
  level: { en: 'Level', de: 'Stufe' },
}
const statNames = new Set(['str', 'dex', 'con', 'int', 'wis', 'cha'])

/** A plain-language name for a block reference ("playbook/the-heavy#hp" → "HP"). */
export function referenceLabel(reference: string, entryOf: EntryOf, language: Language): string {
  const [entryId, rest = ''] = reference.split('#')
  const blockId = rest.split(/[/:]/)[0]
  if (shortNames[blockId]) return shortNames[blockId][language]
  const stat = /^stat-(\w+)$/.exec(blockId)?.[1]
  if (stat && statNames.has(stat)) return stat.toUpperCase()
  const entry = entryOf(entryId)
  const block = findBlock(entry?.blocks, blockId) as (Block & { label?: LocalizedText; name?: LocalizedText }) | undefined
  const own = text(block?.label ?? block?.name, language)
  const entryName = text(entry?.name, language)
  if (own && entryName && !entryId.startsWith('playbook/')) return `${entryName}: ${own}`
  return own || entryName || blockId.replace(/-/g, ' ')
}

/** A short text for a value: numbers and texts as they are, a tick as ✓, nothing as –. */
export function valueLabel(value: unknown): string {
  if (value === undefined || value === null || value === false || value === '') return '–'
  if (value === true) return '✓'
  if (typeof value === 'number' || typeof value === 'string') return String(value).length > 40 ? `${String(value).slice(0, 39)}…` : String(value)
  if (Array.isArray(value)) return value.every((v) => typeof v === 'string') ? String(value.length) : '…'
  return '…'
}

/** What a changed path is, in plain words, given the record it is in. */
export function pathLabel(path: string, record: { inventory?: { id: string; entryId: string }[] } | undefined, entryOf: EntryOf, language: Language, words: { name: string; steading: string; item: string; inserts: string }): string {
  const [first, second, third] = pathSegments(path)
  if (first === 'values' && second) return referenceLabel(second, entryOf, language)
  if (first === 'name') return words.name
  if (first === 'insertIds') return words.inserts
  if (first === 'inventory' && second) {
    const item = record?.inventory?.find((i) => i.id === second)
    const name = item ? text(entryOf(item.entryId)?.name, language) : ''
    return [name || words.item, third && third !== '~order' ? third : ''].filter(Boolean).join(': ')
  }
  if (first === 'steading') return [words.steading, ...pathSegments(path).slice(1).filter((s) => !/^[0-9a-f-]{20,}$/.test(s))].join(': ')
  return pathSegments(path).join(' · ')
}
