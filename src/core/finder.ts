// The finder (SEARCH.md, step 3.2b): one search over every entry. Search as you type, names count
// most, small typos still find things ("defy dangr" finds Defy Danger), and a name matches in both
// languages (the German is our own translation and may not use the word you expect). Every word typed
// has to match somewhere: in a name, a tag or the entry's text (in the language shown).
// Pure functions, so the ranking can be tested.
import type { Block, Entry, LanguageCode } from './model'
import { textIn } from './model'
import { isGmEntry } from './gmReference'

/** The filter chips (SEARCH.md 2); "gm" (agenda, principles, GM moves) only in campaigns you run (step 6.2). */
export type FinderKind = 'moves' | 'gear' | 'arcana' | 'monsters' | 'places' | 'lore' | 'inserts' | 'gm' | 'other'
export const finderKinds: FinderKind[] = ['moves', 'gear', 'arcana', 'monsters', 'places', 'lore', 'inserts', 'gm', 'other']

export function finderKindOf(entry: Entry): FinderKind {
  if (isGmEntry(entry)) return 'gm'
  switch (entry.kind) {
    case 'move':
      return 'moves'
    case 'item':
      return 'gear'
    case 'arcanum':
      return 'arcana'
    case 'monster':
      return 'monsters'
    case 'place':
      return 'places'
    case 'lore':
      return 'lore'
    case 'insert':
      return 'inserts'
    default:
      return 'other'
  }
}

/** Lower case, markup and accents gone (ä → a, ß → ss), so "kampf" finds "Kämpfer". */
export function normalize(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

const wordsOf = (text: string) => normalize(text).split(/[^a-z0-9]+/).filter(Boolean)

/** All the text of some blocks in one language (options, item tags, results included). */
export function textsOf(blocks: Block[], language: LanguageCode): string[] {
  return blocks.flatMap((block): string[] => {
    switch (block.type) {
      case 'text':
      case 'trigger':
        return [textIn(block.text, language)]
      case 'checkbox':
      case 'fill-in':
        return [textIn(block.label, language)]
      case 'choice':
        return block.options.flatMap((o) => [textIn(o.label, language), ...textsOf(o.details ?? [], language)])
      case 'results':
        return [block.strongHit, block.weakHit, block.miss, block.eitherWay, ...(block.list ?? [])].flatMap((t) => (t ? [textIn(t, language)] : []))
      case 'item':
        return block.details ? [textIn(block.details, language)] : []
      case 'repeat':
        return textsOf(block.blocks, language)
      default:
        return []
    }
  })
}

/** How far apart two words are (letters added, removed, changed or swapped), giving up past `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, rows[i - 2][j - 2] + 1)
      row.push(value)
      best = Math.min(best, value)
    }
    if (best > max) return max + 1
    rows.push(row)
  }
  return rows[a.length][b.length]
}

/** Typos allowed in a word typed: none up to 3 letters, 1 up to 6, then 2. */
const typosAllowed = (word: string) => (word.length <= 3 ? 0 : word.length <= 6 ? 1 : 2)

/** How well a word typed matches one word of the entry: 4 the same, 3 its start, 2 inside it, 1 with typos, 0 not. */
function wordMatch(typed: string, word: string): number {
  if (word === typed) return 4
  if (word.startsWith(typed)) return 3
  if (typed.length >= 3 && word.includes(typed)) return 2
  const allowed = typosAllowed(typed)
  if (!allowed) return 0
  if (editDistance(typed, word, allowed) <= allowed) return 1
  // A typo in a word still being typed: "almta" against "almtaker".
  if (word.length > typed.length && editDistance(typed, word.slice(0, typed.length), allowed) <= allowed) return 1
  return 0
}

const bestMatch = (typed: string, words: Iterable<string>) => {
  let best = 0
  for (const word of words) {
    best = Math.max(best, wordMatch(typed, word))
    if (best === 4) break
  }
  return best
}

/** `text`: every word, the hidden side too (the GM finds an arcanum by its true name); `shown`: snippets come only from the side not hidden (step 5.3). */
type Indexed = { entry: Entry; names: string[]; nameWords: string[]; tagWords: string[]; textWords: Set<string>; text: string; shown: string }

/** The words of every entry, worked out once per language. */
export class FinderIndex {
  private items: Indexed[]
  constructor(entries: Entry[], readonly language: LanguageCode) {
    this.items = entries.map((entry) => {
      const names = [entry.name.en, entry.name.de ?? ''].filter(Boolean).map(normalize)
      const plain = (blocks: Block[]) => textsOf(blocks, language).join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
      const text = plain(entry.blocks)
      const shown = entry.blocks.some((b) => b.hidden) ? plain(entry.blocks.filter((b) => !b.hidden)) : text
      return { entry, names, nameWords: names.flatMap(wordsOf), tagWords: entry.tags.flatMap(wordsOf), textWords: new Set(wordsOf(text)), text, shown }
    })
  }

  /** The entries matching what was typed, best first: names count most, then tags, then text. */
  search(query: string, kinds?: FinderKind[], limit = 50): FinderResult[] {
    const typed = wordsOf(query)
    if (!typed.length) return []
    const whole = normalize(query).trim()
    const results: FinderResult[] = []
    for (const item of this.items) {
      if (kinds && !kinds.includes(finderKindOf(item.entry))) continue
      let score = 0
      let all = true
      for (const word of typed) {
        const name = bestMatch(word, item.nameWords)
        const tag = name ? 0 : bestMatch(word, item.tagWords)
        // Typos in the text only for longer words, or every short word would find half the book.
        const text = name || tag ? 0 : bestMatch(word, item.textWords)
        const inText = text >= 2 || (text === 1 && word.length >= 5) ? text : 0
        if (!name && !tag && !inText) {
          all = false
          break
        }
        score += name ? name * 10 : tag ? tag * 3 : inText
      }
      if (!all) continue
      if (item.names.some((n) => n.startsWith(whole))) score += 30
      else if (item.names.some((n) => n.includes(whole))) score += 15
      results.push({ entry: item.entry, score, snippet: snippetOf(item.shown, typed) })
    }
    return results
      .sort((a, b) => b.score - a.score || textIn(a.entry.name, this.language).localeCompare(textIn(b.entry.name, this.language), this.language))
      .slice(0, limit)
  }
}

export type FinderResult = { entry: Entry; score: number; snippet: string }

/** A short piece of the text around the first word typed that appears in it (empty if none does). */
export function snippetOf(text: string, typed: string[], width = 90): string {
  const plain = normalize(text)
  let at = -1
  for (const word of typed) {
    const i = plain.search(new RegExp(`\\b${word.replace(/[^a-z0-9]/g, '')}`))
    if (i >= 0 && (at < 0 || i < at)) at = i
  }
  if (at < 0) return ''
  const start = Math.max(0, at - 30)
  const end = Math.min(text.length, start + width)
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`
}

/** Keeps the recently opened entries, newest first, at most `limit`. */
export function addRecent(recent: string[], id: string, limit = 10): string[] {
  return [id, ...recent.filter((r) => r !== id)].slice(0, limit)
}
