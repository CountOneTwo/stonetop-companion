// The layout of move lists: level groups, A–Z, a move that needs another of its group under it.
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { arrangeMoves, matchesSearch } from '../../src/core/moveOrder'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })

function movesOf(playbook: string): Entry[] {
  const entries = files[`../../src/content/book1/${playbook}.json`].entries
  const list = entries[0].blocks.find((b) => b.type === 'entry-list')
  if (list?.type !== 'entry-list') throw new Error('no move list')
  return list.entryIds.map((id) => entries.find((e) => e.id === id)!)
}
const layout = (playbook: string, language: 'en' | 'de' = 'en') =>
  arrangeMoves(movesOf(playbook), language).map((g) => ({ level: g.level, moves: g.moves.map((m) => `${'  '.repeat(m.depth)}${m.entry.name[language] ?? m.entry.name.en}`) }))

describe('arrangeMoves', () => {
  it('groups by the level a move needs', () => {
    expect(layout('the-blessed').map((g) => g.level)).toEqual([1, 2, 6])
    expect(layout('the-blessed')[1].moves).toEqual(['Wild Soul'])
  })
  it('puts a move that needs another of its group right under it, indented', () => {
    const first = layout('the-blessed')[0].moves
    const at = first.indexOf('Spirit Tongue')
    expect(first.slice(at, at + 4)).toEqual(['Spirit Tongue', '  Borrow Power', '  Call the Spirits', 'Trackless Step'])
  })
  it('keeps a level 6 move in its group when the move it needs is in another group', () => {
    expect(layout('the-blessed')[2].moves[0]).toBe("Nature's Wrath")
  })
  it('fixes the spots where the book bends the alphabet (the Heavy)', () => {
    const first = layout('the-heavy')[0].moves.filter((m) => !m.startsWith(' '))
    expect(first).toEqual([...first].sort((a, b) => a.localeCompare(b, 'en')))
    expect(first.indexOf('Hard to Kill')).toBeLessThan(first.indexOf('Intimidating'))
    expect(first.indexOf('Terror on the Field')).toBeLessThan(first.indexOf('Unfettered'))
  })
  it('sorts by the names in the language shown', () => {
    const names = layout('the-fox', 'de')[0].moves.filter((m) => !m.startsWith(' '))
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'de')))
  })
  it('loses no move and adds none', () => {
    for (const playbook of ['the-blessed', 'the-fox', 'the-heavy', 'the-judge', 'the-lightbearer', 'the-marshal', 'the-ranger', 'the-seeker', 'the-would-be-hero']) {
      const moves = movesOf(playbook)
      const arranged = arrangeMoves(moves, 'en').flatMap((g) => g.moves.map((m) => m.entry.id))
      expect([...arranged].sort(), playbook).toEqual(moves.map((m) => m.id).sort())
    }
  })
})

describe('matchesSearch', () => {
  const moves = movesOf('the-blessed')
  const find = (search: string, language: 'en' | 'de' = 'en') => moves.filter((m) => matchesSearch(m, search, language)).map((m) => m.name.en)
  it('finds by name, in either language, ignoring case', () => {
    expect(find('spirit tongue')).toContain('Spirit Tongue')
    expect(find('BARK')).toEqual(['Barkskin'])
    expect(find('Geisterzunge', 'de')).toContain('Spirit Tongue')
  })
  it('finds by text, every word', () => {
    expect(find('protective charm')).toContain('Amulets & Talismans')
    expect(find('protective zzz')).toEqual([])
  })
  it('matches everything when empty', () => {
    expect(find('  ')).toHaveLength(moves.length)
  })
})
