import { describe, expect, it } from 'vitest'
import { createNote, linkEntry, linkKey, linkTarget, linkedEntries } from '../../src/core/notes'

describe('note links (steps 6.8 and 8.0)', () => {
  it('turns every kind of target into a key and back', () => {
    const targets = [
      { kind: 'entry', id: 'move/the-heavy/bulwark' },
      { kind: 'entry', id: 'monster/custom-1234' },
      { kind: 'character', id: 'c1' },
      { kind: 'card', boardId: 'b1', cardId: 'k1' },
      { kind: 'note', id: 'n1' },
      { kind: 'block', entryId: 'insert/initiates-of-danu', blockId: 'type' },
      { kind: 'zone', id: 'condition' },
      { kind: 'follower', entryId: 'insert/crew', key: 'box-1' },
      { kind: 'steading', id: 'resources' },
    ] as const
    for (const target of targets) expect(linkTarget(linkKey(target))).toEqual(target)
    expect(linkKey({ kind: 'card', boardId: 'b1', cardId: 'k1' })).toBe('card:b1:k1')
    expect(linkKey({ kind: 'block', entryId: 'insert/crew', blockId: 'tags' })).toBe('insert/crew#tags')
  })

  it('finds only the entries among a note\'s links (for campaign files)', () => {
    let note = createNote('camp', { type: 'gm' }, '', '2026-12-07')
    for (const key of ['move/x', 'character:c1', 'card:b:k', 'note:n2', 'monster/custom-1']) note = linkEntry(note, key)
    expect(linkedEntries(note)).toEqual(['move/x', 'monster/custom-1'])
  })
})
