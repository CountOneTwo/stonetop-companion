// The finder (SEARCH.md): typo-tolerant, names first, both languages, filter by kind, recently used.
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { addRecent, editDistance, FinderIndex, normalize, snippetOf } from '../../src/core/finder'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const entries = Object.values(files).flatMap((f) => f.entries)
const english = new FinderIndex(entries, 'en')
const german = new FinderIndex(entries, 'de')
const top = (index: FinderIndex, query: string, n = 1, kinds?: Parameters<FinderIndex['search']>[1]) =>
  index.search(query, kinds).slice(0, n).map((r) => r.entry.name.en)

describe('finder', () => {
  it('counts letters added, removed, changed or swapped', () => {
    expect(editDistance('dangr', 'danger', 2)).toBe(1)
    expect(editDistance('battel', 'battle', 2)).toBe(1)
    expect(editDistance('abc', 'xyz', 1)).toBe(2)
  })
  it('ignores case, markup and accents', () => {
    expect(normalize('<b>Grabunhold</b> Gefährte Straße')).toBe(' grabunhold  gefahrte strasse')
  })
  it('finds a name first, also with typos', () => {
    expect(top(english, 'defy danger')).toEqual(['Defy Danger'])
    expect(top(english, 'defy dangr')).toEqual(['Defy Danger'])
    expect(top(english, 'barow wight')).toEqual(['Barrow wight'])
    expect(top(english, 'broodfathr')).toEqual(['Broodfather'])
  })
  it('finds a name in the other language too', () => {
    expect(top(english, 'grabunhold')).toEqual(['Barrow wight'])
    expect(top(german, 'barrow wight')).toEqual(['Barrow wight'])
    expect(top(german, 'tiergefahrte')).toEqual(['Animal Companion'])
  })
  it('finds a word still being typed', () => {
    expect(top(english, 'strength')[0]).toBe('Strengthen Your Bond')
  })
  it('narrows to the kinds picked', () => {
    const monsters = english.search('ghost', ['monsters'])
    expect(monsters.length).toBeGreaterThan(0)
    expect(monsters.every((r) => r.entry.kind === 'monster')).toBe(true)
    expect(top(english, 'ghost', 1, ['inserts'])).toEqual(['Ghost'])
  })
  it('needs every word to match somewhere', () => {
    expect(english.search('defy qqqqzzz')).toEqual([])
  })
  it('cuts a snippet around the word found', () => {
    expect(snippetOf('When you act despite an imminent threat, roll +STAT.', ['threat'])).toContain('threat')
    expect(snippetOf('Nothing here.', ['threat'])).toBe('')
  })
  it('keeps the last 10 opened, newest first, without doubles', () => {
    let recent: string[] = []
    for (let n = 0; n < 12; n++) recent = addRecent(recent, `e${n}`)
    recent = addRecent(recent, 'e5')
    expect(recent).toHaveLength(10)
    expect(recent[0]).toBe('e5')
    expect(recent.filter((r) => r === 'e5')).toHaveLength(1)
  })
})
