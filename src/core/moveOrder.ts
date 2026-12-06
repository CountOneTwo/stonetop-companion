// How a list of moves is laid out (decided 2026-12-06), building on the book's order: grouped by the
// level a move needs ("From level 1", "From level 2", "From level 6"), alphabetical within a group
// (in the language shown; the book bends the alphabet in a few places to fit its columns, the app
// doesn't), and a move that needs another move of the same group placed right under it, indented.
// Also the search over a list of moves.
import type { Block, CheckboxBlock, Entry, LanguageCode } from './model'
import { textIn } from './model'

export type ArrangedMove = { entry: Entry; depth: number }
export type MoveGroup = { level: number; moves: ArrangedMove[] }

function ruleOf(entry: Entry) {
  const box = entry.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined
  return box?.rule ?? {}
}

/** The level a move needs: 1 unless its box says more ("Requires level 6+"). */
export function levelOf(entry: Entry): number {
  return ruleOf(entry).minimumLevel ?? 1
}

/** Arranges moves into level groups, A–Z, each move that needs another of its group under that one. */
export function arrangeMoves(entries: Entry[], language: LanguageCode): MoveGroup[] {
  const ids = new Set(entries.map((e) => e.id))
  const byName = (a: Entry, b: Entry) => textIn(a.name, language).localeCompare(textIn(b.name, language), language)
  const parentOf = new Map<string, string>()
  for (const entry of entries) {
    const parent = (ruleOf(entry).requires ?? []).find((id) => ids.has(id) && id !== entry.id)
    const parentEntry = parent ? entries.find((e) => e.id === parent) : undefined
    if (parentEntry && levelOf(parentEntry) === levelOf(entry)) parentOf.set(entry.id, parentEntry.id)
  }
  const childrenOf = (id: string) => entries.filter((e) => parentOf.get(e.id) === id).sort(byName)
  const levels = [...new Set(entries.map(levelOf))].sort((a, b) => a - b)
  return levels.map((level) => {
    const moves: ArrangedMove[] = []
    const add = (entry: Entry, depth: number) => {
      moves.push({ entry, depth })
      for (const child of childrenOf(entry.id)) add(child, depth + 1)
    }
    for (const entry of entries.filter((e) => levelOf(e) === level && !parentOf.has(e.id)).sort(byName)) add(entry, 0)
    return { level, moves }
  })
}

function blockTexts(blocks: Block[], language: LanguageCode): string[] {
  return blocks.flatMap((block): string[] => {
    switch (block.type) {
      case 'text':
        return [textIn(block.text, language)]
      case 'checkbox':
      case 'fill-in':
        return [textIn(block.label, language)]
      case 'choice':
        return block.options.flatMap((o) => [textIn(o.label, language), ...blockTexts(o.details ?? [], language)])
      default:
        return []
    }
  })
}

/**
 * Whether a move matches what was typed in the search box: every word appears in its name (either
 * language) or its text (the language shown). Case and markup don't matter.
 */
export function matchesSearch(entry: Entry, search: string, language: LanguageCode): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const haystack = [entry.name.en, entry.name.de ?? '', ...blockTexts(entry.blocks, language)]
    .join(' ')
    .replace(/<[^>]+>/g, '')
    .toLowerCase()
  return words.every((word) => haystack.includes(word))
}
