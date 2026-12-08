// Levelling up (the Level Up move): XP and level, the moves to choose, the move count check.
import { describe, expect, it } from 'vitest'
import type { BlockValue, CheckboxBlock, Entry } from '../../src/core/model'
import { evenLevelExtras, levelUpChanges, moveCountWarnings, movesLeft, newMoveChoices, playbookMoveCount } from '../../src/core/levelUp'
import { valueReference } from '../../src/core/sheet'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const heavy = entryOf('playbook/the-heavy')!
const tick = (id: string, times: BlockValue = true) => ({ [valueReference(id, (entryOf(id)!.blocks[0] as CheckboxBlock).id)]: times })
const at = (xp: number, level: number) => ({ [valueReference(heavy.id, 'xp')]: xp, [valueReference(heavy.id, 'level')]: level })

describe('levelling up', () => {
  it('subtracts 6 + twice the level and keeps the rest', () => {
    expect(levelUpChanges(heavy, at(9, 1))).toEqual([
      ['playbook/the-heavy#xp', 1],
      ['playbook/the-heavy#level', 2],
    ])
    expect(levelUpChanges(heavy, at(7, 1))).toEqual([])
    expect(levelUpChanges(heavy, at(10, 2))).toEqual([
      ['playbook/the-heavy#xp', 0],
      ['playbook/the-heavy#level', 3],
    ])
  })
  it('offers moves not taken that the new level allows', () => {
    const choices = newMoveChoices(heavy, [], at(0, 2), entryOf).playbook.map((m) => m.id)
    expect(choices).toContain('move/the-heavy/seasoned-warrior') // level 2+
    expect(choices).not.toContain('move/the-heavy/cut-from-granite') // level 6+
    expect(choices).not.toContain('move/the-heavy/dangerous') // printed ticked: taken
    expect(choices).not.toContain('move/the-heavy/berserker') // needs Battle Joy
    expect(newMoveChoices(heavy, [], { ...at(0, 2), ...tick('move/the-heavy/battle-joy') }, entryOf).playbook.map((m) => m.id)).toContain('move/the-heavy/berserker')
  })
  it('offers Improved Stat until taken three times', () => {
    expect(newMoveChoices(heavy, [], { ...at(0, 3), ...tick('move/the-heavy/improved-stat', 2) }, entryOf).playbook.map((m) => m.id)).toContain('move/the-heavy/improved-stat')
    expect(newMoveChoices(heavy, [], { ...at(0, 3), ...tick('move/the-heavy/improved-stat', 3) }, entryOf).playbook.map((m) => m.id)).not.toContain('move/the-heavy/improved-stat')
  })
  it('allows the starting moves plus one per level after the first', () => {
    // The Heavy: Dangerous, Hard to Kill, Armored OR Uncanny: 3 at level 1.
    const start = { ...tick('move/the-heavy/armored') }
    expect(playbookMoveCount(heavy, { ...start, ...at(0, 1) }, entryOf)).toEqual({ taken: 3, allowed: 3 })
    expect(moveCountWarnings(heavy, { ...start, ...at(0, 1) }, entryOf)).toEqual([])
    const extra = { ...start, ...tick('move/the-heavy/battle-joy'), ...at(0, 1) }
    expect(moveCountWarnings(heavy, extra, entryOf)).toEqual([{ key: 'rules.tooManyMoves', count: 4, maximum: 3, level: 1 }])
    expect(moveCountWarnings(heavy, { ...extra, ...at(0, 2) }, entryOf)).toEqual([])
  })
  it('says how many moves are left to pick, counting level-picked insert moves', () => {
    const start = { ...tick('move/the-heavy/armored') }
    expect(movesLeft(heavy, [], { ...start, ...at(0, 1) }, entryOf)).toBe(0)
    expect(movesLeft(heavy, [], { ...start, ...at(0, 3) }, entryOf)).toBe(2)
    expect(movesLeft(heavy, [], { ...start, ...tick('move/the-heavy/battle-joy'), ...at(0, 3) }, entryOf)).toBe(1)
    // Printed-ticked insert moves and the Ghost's consequences don't count; a move picked from an insert does.
    const ghost = entryOf('insert/ghost')!
    const picked = { ...ghost, id: 'insert/picked-at-level-up' }
    const companion = entryOf('insert/animal-companion')!
    const values = { ...start, ...tick('move/animal-companion/loyal-to-the-end'), ...tick('move/ghost/quarry'), ...at(0, 3) }
    expect(movesLeft(heavy, [companion, ghost], values, entryOf)).toBe(2)
    expect(movesLeft(heavy, [companion, picked], values, entryOf)).toBe(1)
    expect(movesLeft(heavy, [], { ...start, ...tick('move/the-heavy/battle-joy'), ...at(0, 1) }, entryOf)).toBe(0)
  })
})

describe('even levels', () => {
  const lightbearer = entryOf('playbook/the-lightbearer')!
  const blessed = entryOf('playbook/the-blessed')!
  const invocations = entryOf('insert/invocations')!
  it('offers the Invocations not learned yet, not as the new move', () => {
    const ids = all.filter((e) => e.id.startsWith('move/') && JSON.stringify(invocations.blocks).includes(e.id)).map((e) => e.id)
    expect(ids.length).toBeGreaterThan(1)
    const values = tick(ids[0])
    const extras = evenLevelExtras(lightbearer, [invocations], values, entryOf, 4)
    expect(extras.invocations?.map((m) => m.id)).not.toContain(ids[0])
    expect(extras.invocations?.length).toBe(ids.length - 1)
    expect(newMoveChoices(lightbearer, [invocations], values, entryOf).inserts.some((g) => g.insert.id === invocations.id)).toBe(false)
  })
  it('gives nothing on an odd level', () => {
    expect(evenLevelExtras(lightbearer, [invocations], {}, entryOf, 3)).toEqual({})
  })
  it('tells how much Stock the Blessed’s pouch holds: 3, +1 per even level', () => {
    expect(evenLevelExtras(blessed, [], {}, entryOf, 2).stock).toBe(4)
    expect(evenLevelExtras(blessed, [], {}, entryOf, 6).stock).toBe(6)
  })
  it('tells how much Stock the Seeker’s pouch from Initiate of the Secret Arts holds (82 f)', () => {
    const seeker = entryOf('playbook/the-seeker')!
    const initiate = tick('move/the-seeker/initiate-of-the-secret-arts')
    expect(evenLevelExtras(seeker, [], initiate, entryOf, 2).seekerStock).toBe(4)
    expect(evenLevelExtras(seeker, [], initiate, entryOf, 6).seekerStock).toBe(6)
    expect(evenLevelExtras(seeker, [], {}, entryOf, 2).seekerStock).toBeUndefined()
    expect(evenLevelExtras(seeker, [], initiate, entryOf, 3)).toEqual({})
    expect(evenLevelExtras(blessed, [], {}, entryOf, 2).seekerStock).toBeUndefined()
  })
  it('never counts arcana moves toward the moves left (97 c)', () => {
    const start = { ...tick('move/the-heavy/armored'), ...at(0, 3) }
    const withArcanum = { ...start, [valueReference('move/azure-hand/battery', 'taken')]: true }
    expect(movesLeft(heavy, [], withArcanum, entryOf)).toBe(movesLeft(heavy, [], start, entryOf))
  })
})
