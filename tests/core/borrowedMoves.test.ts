// Moves taken from another playbook: which are offered, picking one, unticking the box.
import { describe, expect, it } from 'vitest'
import type { BlockValue, CheckboxBlock, Entry } from '../../src/core/model'
import { borrowableMoves, borrowedMoves, borrowReference, dropBorrowed, pickBorrowed, qualifies } from '../../src/core/borrowedMoves'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const get = (id: string) => entryOf(id)!
const playbooks = all.filter((e) => e.kind === 'playbook')
const boxOf = (id: string) => get(id).blocks[0] as CheckboxBlock

const heavy = get('playbook/the-heavy')
const warrior = get('move/the-heavy/seasoned-warrior')
const warriorBox = boxOf(warrior.id)
const levelTrack = heavy.blocks.find((b) => b.type === 'track' && b.id === 'level')!
const atLevel = (level: number): Record<string, BlockValue> => ({ [`playbook/the-heavy#${levelTrack.id}`]: level, [`${warrior.id}#${warriorBox.id}`]: 1 })
const apply = (values: Record<string, BlockValue>, changes: [string, BlockValue | undefined][]) => {
  const next = { ...values }
  for (const [k, v] of changes) {
    if (v === undefined) delete next[k]
    else next[k] = v
  }
  return next
}

describe('moves from other playbooks', () => {
  it('knows the four moves and their playbooks', () => {
    expect(warriorBox.borrows?.playbookIds).toEqual(['playbook/the-fox', 'playbook/the-marshal', 'playbook/the-ranger', 'playbook/the-seeker'])
    expect(boxOf('move/the-would-be-hero/versatile').borrows?.anyOther).toBe(true)
    expect(boxOf('move/the-marshal/arts-of-war').borrows).toBeDefined()
    expect(boxOf('move/the-ranger/worldly').borrows).toBeDefined()
  })
  it('joins Versatile’s text the extraction cut in two', () => {
    const texts = get('move/the-would-be-hero/versatile').blocks.filter((b) => b.type === 'text').map((b) => (b.type === 'text' ? b.text.en : ''))
    expect(texts.some((t) => t.endsWith("You can't take Improved Stat or Superior Stat."))).toBe(true)
    expect(texts).not.toContain('Stat or Superior Stat.')
  })
  it('offers only the playbooks named, no Improved or Superior Stat, only moves the level allows', () => {
    const offered = borrowableMoves(warriorBox, heavy, playbooks, atLevel(2), entryOf)
    expect(offered.map((g) => g.playbook.id).sort()).toEqual(['playbook/the-fox', 'playbook/the-marshal', 'playbook/the-ranger', 'playbook/the-seeker'])
    const ids = offered.flatMap((g) => g.moves.map((m) => m.id))
    expect(ids.some((id) => /improved-stat|superior-stat/.test(id))).toBe(false)
    expect(ids.every((id) => (boxOf(id).rule?.minimumLevel ?? 1) <= 2)).toBe(true)
    const higher = borrowableMoves(warriorBox, heavy, playbooks, atLevel(6), entryOf).flatMap((g) => g.moves)
    expect(higher.length).toBeGreaterThan(ids.length)
  })
  it('waives only the playbook requirement: a move that needs another move needs it taken', () => {
    const needing = get('move/the-fox/parry-and-riposte')
    expect(qualifies((needing.blocks[0] as CheckboxBlock).rule, heavy, atLevel(10), entryOf)).toBe(false)
    expect(qualifies((needing.blocks[0] as CheckboxBlock).rule, heavy, { ...atLevel(10), ['move/the-fox/skill-at-arms#' + boxOf('move/the-fox/skill-at-arms').id]: true }, entryOf)).toBe(true)
    expect(qualifies({ requiresPlaybook: 'playbook/the-fox' }, heavy, atLevel(1), entryOf)).toBe(true)
  })
  it('picking a move ticks it and lists it; changing unticks the old; unticking the box clears it', () => {
    const [first, second] = borrowableMoves(warriorBox, heavy, playbooks, atLevel(2), entryOf)[0].moves
    let values = apply(atLevel(2), pickBorrowed(warrior, warriorBox, 0, first.id, atLevel(2), entryOf))
    expect(values[borrowReference(warrior.id, warriorBox, 0)]).toBe(first.id)
    expect(values[`${first.id}#${boxOf(first.id).id}`]).toBeTruthy()
    expect(borrowedMoves(heavy, values, entryOf).map((b) => b.move.id)).toEqual([first.id])
    expect(borrowableMoves(warriorBox, heavy, playbooks, values, entryOf).flatMap((g) => g.moves).map((m) => m.id)).not.toContain(first.id)
    values = apply(values, pickBorrowed(warrior, warriorBox, 0, second.id, values, entryOf))
    expect(values[`${first.id}#${boxOf(first.id).id}`]).toBeUndefined()
    expect(borrowedMoves(heavy, values, entryOf).map((b) => b.move.id)).toEqual([second.id])
    values = apply({ ...values, [`${warrior.id}#${warriorBox.id}`]: 0 }, dropBorrowed(warrior, warriorBox, 0, values, entryOf))
    expect(values[`${second.id}#${boxOf(second.id).id}`]).toBeUndefined()
    expect(borrowedMoves(heavy, values, entryOf)).toEqual([])
  })
})
