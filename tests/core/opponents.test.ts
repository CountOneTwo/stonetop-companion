import { describe, expect, it } from 'vitest'
import { bookEntries } from '../../src/content/library'
import type { Entry } from '../../src/core/model'
import { addOpponents, attackDice, changeOpponent, inOrder, opponentOf, quickOpponent } from '../../src/core/opponents'

const monsters = [...bookEntries.values()].filter((e) => e.kind === 'monster')
const withStats = (test: (s: { baseHp?: number; damage?: unknown[] }) => boolean) =>
  monsters.find((m) => m.blocks.some((b) => b.type === 'stats' && test(b as never))) as Entry

describe('opponents (step 6.4)', () => {
  it('takes HP, armor and attacks from the monster', () => {
    const monster = withStats((s) => s.baseHp !== undefined && !!s.damage?.length)
    const stats = monster.blocks.find((b) => b.type === 'stats') as { baseHp: number; armor?: number; damage: unknown[] }
    const o = opponentOf(monster)
    expect(o.entryId).toBe(monster.id)
    expect(o.hp).toBe(stats.baseHp)
    expect(o.maximumHp).toBe(stats.baseHp)
    expect(o.armor).toBe(stats.armor ?? 0)
    expect(o.damage).toEqual(stats.damage)
    expect(o.damage).not.toBe(stats.damage)
    expect(o.note).toBe('')
  })

  it('has no maximum when the book gives no HP', () => {
    const o = opponentOf(withStats((s) => s.baseHp === undefined))
    expect(o.hp).toBe(0)
    expect(o.maximumHp).toBeUndefined()
  })

  it('numbers several of the same monster, the first one already there becoming 1', () => {
    const monster = monsters[0]
    const one = addOpponents([], monster, 1)
    expect(one[0].number).toBeUndefined()
    const three = addOpponents(one, monster, 2)
    expect(three.map((o) => o.number)).toEqual([1, 2, 3])
    expect(three[0].id).toBe(one[0].id)
    const other = addOpponents(three, monsters[1], 1)
    expect(other[3].number).toBeUndefined()
    expect(addOpponents([], monster, 2).map((o) => o.number)).toEqual([1, 2])
  })

  it('makes a quick opponent of your own', () => {
    const o = quickOpponent('Bandit', 6, 1, ' d6 ')
    expect(o).toMatchObject({ name: { en: 'Bandit' }, hp: 6, maximumHp: 6, armor: 1, damage: [{ dice: 'd6', tags: [] }] })
    expect(o.entryId).toBeUndefined()
    expect(quickOpponent('Wolf', 3, 0, '').damage).toEqual([])
  })

  it('puts the defeated below, keeping the order added', () => {
    const [a, b, c] = ['A', 'B', 'C'].map((n) => quickOpponent(n, 3, 0, 'd6'))
    const fight = changeOpponent([a, b, c], a.id, { hp: 0 })
    expect(inOrder(fight).map((o) => o.name.en)).toEqual(['B', 'C', 'A'])
    expect(fight[1]).toBe(b)
  })

  it('writes an attack as rolled', () => {
    expect(attackDice({ dice: 'd8', tags: [] })).toBe('d8')
    expect(attackDice({ dice: 'd12', bonus: 5, tags: [] })).toBe('d12+5')
    expect(attackDice({ dice: 'd6', bonus: -1, tags: [] })).toBe('d6-1')
  })
})
