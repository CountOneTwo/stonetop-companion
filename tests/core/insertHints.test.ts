import { describe, expect, it } from 'vitest'
import { getEntry } from '../../src/content/library'
import { allInsertHints, applyHint, hintEffects, hintsOn, undoHint } from '../../src/core/insertHints'
import { followerCards } from '../../src/core/followers'
import type { BlockValue } from '../../src/core/model'

const apply = (values: Record<string, BlockValue>, changes: [string, BlockValue | undefined][]) => {
  const next = { ...values }
  for (const [key, value] of changes) {
    if (value === undefined) delete next[key]
    else next[key] = value
  }
  return next
}

describe('insert hints (step 8.2)', () => {
  it('every hint names a move, a box it has, and an insert that exist', () => {
    for (const hint of allInsertHints) {
      const move = getEntry(hint.move)
      expect(move, hint.id).toBeDefined()
      expect(getEntry(hint.insert), hint.id).toBeDefined()
      if (hint.box) expect(move!.blocks.some((b) => b.type === 'checkbox' && b.id === hint.box), hint.id).toBe(true)
      else expect(hint.perTime, hint.id).toBe(true)
      expect(hint.text.de, hint.id).toBeTruthy()
      if (hint.apply?.tick) expect(getEntry(hint.insert)!.blocks.some((b) => b.id === hint.apply!.tick), hint.id).toBe(true)
    }
  })

  it('shows a hint per ticked option, and per time taken', () => {
    expect(hintsOn('insert/crew', {}, getEntry)).toEqual([])
    const values = { 'move/the-marshal/veteran-crew#taken': 2, 'move/the-marshal/veteran-crew#box-3': true }
    expect(hintsOn('insert/crew', values, getEntry).map((s) => s.key)).toEqual(['hint/veteran-crew-hp', 'hint/veteran-crew-reselect/1', 'hint/veteran-crew-reselect/2'])
    expect(hintsOn('insert/animal-companion', { 'move/the-ranger/magnificent-specimen#taken': 1 }, getEntry).map((s) => s.hint.id)).toEqual(['magnificent-specimen'])
  })

  it('Do it changes the crew; unticking the move takes it back', () => {
    let values: Record<string, BlockValue> = {
      'move/the-marshal/veteran-crew#taken': 1,
      'move/the-marshal/veteran-crew#box-2': true,
      'move/the-marshal/heroes-to-the-last#taken': 2,
      'move/the-marshal/heroes-to-the-last#box-1': true,
      'move/the-marshal/heroes-to-the-last#box-4': true,
    }
    for (const s of hintsOn('insert/crew', values, getEntry).filter((s) => s.hint.apply)) values = apply(values, applyHint(s))
    expect(values['insert/crew#exceptional']).toBe(true)
    const states = hintsOn('insert/crew', values, getEntry)
    expect(hintEffects(states, 'd6')).toEqual({ picks: {}, hp: 0, die: 'd10' })
    const crew = followerCards(getEntry('insert/crew')!, values, getEntry)[0]
    expect(crew.damage).toBe('d10')
    expect(crew.tags.map((t) => t.en)).toContain('exceptional')
    const exceptional = states.find((s) => s.hint.id === 'heroes-exceptional')!
    values = apply(values, undoHint(exceptional))
    expect(values['insert/crew#exceptional']).toBeUndefined()
    // Heroes to the Last's die step alone, without Veteran Crew's d8: d6 → d8.
    const noVeteran = { ...values, 'move/the-marshal/veteran-crew#box-2': false }
    expect(hintEffects(hintsOn('insert/crew', noVeteran, getEntry), 'd6').die).toBe('d8')
  })

  it('adds HP each and tag picks', () => {
    let values: Record<string, BlockValue> = { 'move/the-marshal/veteran-crew#taken': 2, 'move/the-marshal/veteran-crew#box-1': true, 'move/the-marshal/veteran-crew#box-3': true }
    for (const s of hintsOn('insert/crew', values, getEntry).filter((s) => s.hint.apply)) values = apply(values, applyHint(s))
    expect(hintEffects(hintsOn('insert/crew', values, getEntry), 'd6')).toEqual({ picks: { tags: 2 }, hp: 2, die: 'd6' })
    expect(followerCards(getEntry('insert/crew')!, values, getEntry)[0].hp?.maximum).toBe(8)
  })
})
