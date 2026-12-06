// Improved/Superior Stat raise a stat: ticking adds +1 to the stat picked, unticking takes it off again.
import { describe, expect, it } from 'vitest'
import type { BlockValue, CheckboxBlock, Entry } from '../../src/core/model'
import { lowerChanges, raisableStats, raiseChanges, raisedReference, statRaiseMax } from '../../src/core/statRaise'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)!
const heavy = entryOf('playbook/the-heavy')
const improved = entryOf('move/the-heavy/improved-stat')
const superior = entryOf('move/the-heavy/superior-stat')
const box = (move: Entry) => move.blocks[0] as CheckboxBlock
const stats = heavy.blocks.find((b) => b.type === 'stats')!
const stat = (s: string) => `playbook/the-heavy#${stats.id}/${s}`
const apply = (values: Record<string, BlockValue>, changes: [string, BlockValue | undefined][]) =>
  Object.fromEntries([...Object.entries(values), ...changes]) as Record<string, BlockValue>

describe('moves that raise a stat', () => {
  it('knows them and their maximum, in every playbook', () => {
    expect(statRaiseMax(improved)).toBe(2)
    expect(statRaiseMax(superior)).toBe(3)
    expect(statRaiseMax(entryOf('move/the-heavy/battle-joy'))).toBeUndefined()
    for (const playbook of all.filter((e) => e.kind === 'playbook')) {
      const slug = playbook.id.split('/')[1]
      expect(statRaiseMax(entryOf(`move/${slug}/improved-stat`)), slug).toBe(2)
      expect(statRaiseMax(entryOf(`move/${slug}/superior-stat`)), slug).toBe(3)
    }
  })
  it('offers the stats with a score below the maximum', () => {
    const values = { [stat('STR')]: 2, [stat('DEX')]: 1, [stat('CON')]: 0 }
    expect(raisableStats(heavy, values, 2)).toEqual(['DEX', 'CON'])
    expect(raisableStats(heavy, values, 3)).toEqual(['STR', 'DEX', 'CON'])
  })
  it('raises on each tick and lowers the last one on unticking', () => {
    let values: Record<string, BlockValue> = { [stat('DEX')]: 0, [stat('CON')]: 1 }
    values = apply(values, raiseChanges(improved, box(improved), heavy, values, 'DEX'))
    values = apply(values, raiseChanges(improved, box(improved), heavy, values, 'CON'))
    const ref = `move/the-heavy/improved-stat#${box(improved).id}`
    expect(values[ref]).toBe(2)
    expect(values[stat('DEX')]).toBe(1)
    expect(values[stat('CON')]).toBe(2)
    expect(values[raisedReference(ref)]).toEqual(['DEX', 'CON'])
    values = apply(values, lowerChanges(improved, box(improved), heavy, values))
    expect(values[ref]).toBe(1)
    expect(values[stat('CON')]).toBe(1)
    expect(values[stat('DEX')]).toBe(1)
    values = apply(values, lowerChanges(improved, box(improved), heavy, values))
    expect(values[ref]).toBe(0)
    expect(values[stat('DEX')]).toBe(0)
  })
})
