// The GM's reference: agenda, principles and GM moves, in groups (core/gmReference.ts, step 6.2).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { gmReference, isGmEntry } from '../../src/core/gmReference'
import { finderKindOf, FinderIndex } from '../../src/core/finder'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)

describe('the GM reference', () => {
  it('groups agenda, principles and every kind of GM move, in book order', () => {
    const groups = gmReference(all)
    expect(groups.map((g) => [g.group, g.entries.length])).toEqual([
      ['gm-agenda', 1],
      ['gm-principle', 13],
      ['gm-move', 13],
      ['exploration-gm-move', 7],
      ['homefront-gm-move', 10],
      ['threat-move', 8],
    ])
    expect(groups[2].entries.map((e) => e.name.en)).toContain('Hurt someone')
  })
  it('player moves are not GM material', () => {
    const defy = all.find((e) => e.name.en === 'Defy Danger')!
    expect(isGmEntry(defy)).toBe(false)
    expect(finderKindOf(defy)).toBe('moves')
  })
  it('the finder files GM material under its own chip; left out of the index it is not found', () => {
    const hurt = all.find((e) => e.id === 'gm-move/hurt-someone')!
    expect(finderKindOf(hurt)).toBe('gm')
    expect(new FinderIndex(all, 'en').search('hurt someone')[0]?.entry.id).toBe(hurt.id)
    const players = new FinderIndex(all.filter((e) => !isGmEntry(e)), 'en')
    expect(players.search('hurt someone').some((r) => isGmEntry(r.entry))).toBe(false)
  })
})
