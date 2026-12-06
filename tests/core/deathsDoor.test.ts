import { describe, expect, it } from 'vitest'
import { bookEntries, getEntry } from '../../src/content/library'
import { deathsDoorId, deathsDoorMoves, deathsDoorTwists } from '../../src/core/deathsDoor'
import type { BlockValue, Entry } from '../../src/core/model'
import { valueReference } from '../../src/core/sheet'

const all = [...bookEntries.values()]
const moves = deathsDoorMoves(all)
const playbook = (id: string) => getEntry(id) as Entry

describe("Death's Door (0 HP)", () => {
  it('has the move with a roll', () => {
    expect(getEntry(deathsDoorId)?.blocks.some((b) => b.type === 'roll')).toBe(true)
  })

  it('finds the moves that change it', () => {
    expect(moves.map((m) => m.id)).toEqual(expect.arrayContaining(['move/the-heavy/hard-to-kill', 'move/the-heavy/unstoppable', 'move/the-would-be-hero/never-gonna-keep-me-down']))
  })

  it('points out a taken move, not an untaken one', () => {
    const heavy = playbook('playbook/the-heavy')
    const values: Record<string, BlockValue> = { [valueReference('move/the-heavy/unstoppable', 'taken')]: true }
    const names = deathsDoorTwists(heavy, values, moves).map((t) => t.name.en)
    expect(names).toContain('Unstoppable')
    // Hard to Kill is printed ticked on the Heavy (a starting move).
    expect(names).toContain('Hard to Kill')
    expect(deathsDoorTwists(playbook('playbook/the-lightbearer'), {}, moves)).toEqual([])
  })

  it("points out the Would-be Hero's Destined background", () => {
    const hero = playbook('playbook/the-would-be-hero')
    const twists = deathsDoorTwists(hero, { [valueReference(hero.id, 'background')]: ['destined'] }, moves)
    expect(twists.map((t) => t.name.en)).toEqual(['Destined'])
    expect(twists[0].text.en).toMatch(/6- on Death's Door/)
    expect(deathsDoorTwists(hero, { [valueReference(hero.id, 'background')]: ['driven'] }, moves)).toEqual([])
  })
})
