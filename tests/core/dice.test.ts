// The dice rules (DICE.md): bands, advantage/disadvantage, debilities, damage, history.
import { describe, expect, it } from 'vitest'
import { addToHistory, bandOf, combineEdge, parseDamage, rollDamage, rollDie, rollStat, type RollResult } from '../../src/core/dice'

/** A random source that gives these die faces (for a die of `sides`), in order. */
const faces = (sides: number, ...values: number[]) => {
  let n = 0
  return () => (values[n++ % values.length] - 1) / sides
}

describe('dice', () => {
  it('rolls every face of a die, never 0 or more than its sides', () => {
    expect(rollDie(6, () => 0)).toBe(1)
    expect(rollDie(6, () => 0.9999999)).toBe(6)
  })
  it('bands: 10+ strong hit, 7–9 weak hit, 6- miss', () => {
    expect([bandOf(12), bandOf(10), bandOf(9), bandOf(7), bandOf(6), bandOf(-1)]).toEqual(['strong', 'strong', 'weak', 'weak', 'miss', 'miss'])
  })
  it('a stat roll is 2d6 + the stat', () => {
    const roll = rollStat('STR', 2, false, 0, faces(6, 3, 4))
    expect(roll).toMatchObject({ dice: [3, 4], dropped: undefined, total: 9, band: 'weak', edge: 0 })
  })
  it('advantage drops the lowest of 3d6, disadvantage the highest', () => {
    expect(rollStat('DEX', 0, false, 1, faces(6, 2, 6, 5))).toMatchObject({ dice: [2, 6, 5], dropped: 0, total: 11, band: 'strong' })
    expect(rollStat('DEX', 0, false, -1, faces(6, 2, 6, 5))).toMatchObject({ dropped: 1, total: 7, band: 'weak' })
  })
  it('a debility gives disadvantage; with advantage they cancel out', () => {
    expect(combineEdge(true, 0)).toEqual({ edge: -1, cancelled: false })
    expect(combineEdge(true, 1)).toEqual({ edge: 0, cancelled: true })
    expect(combineEdge(true, -1)).toEqual({ edge: -1, cancelled: false })
    expect(combineEdge(false, 1)).toEqual({ edge: 1, cancelled: false })
    const roll = rollStat('CON', -1, true, 1, faces(6, 1, 2))
    expect(roll).toMatchObject({ dice: [1, 2], total: 2, band: 'miss', edge: 0, cancelled: true, debility: true })
  })
  it('reads damage dice as printed', () => {
    expect(parseDamage('d10')).toEqual({ count: 1, sides: 10, bonus: 0 })
    expect(parseDamage('d6+2')).toEqual({ count: 1, sides: 6, bonus: 2 })
    expect(parseDamage('2d4')).toEqual({ count: 2, sides: 4, bonus: 0 })
    expect(parseDamage('none')).toBeUndefined()
  })
  it('damage with advantage rolls the main die twice and keeps the higher, then adds the bonus dice (p. 230)', () => {
    // d10 twice (3, 8), then +1d6 (4): 8 + 4.
    let n = 0
    const values = [0.25, 0.75, 0.5]
    const roll = rollDamage('d10', 1, [6], () => values[n++])!
    expect(roll.main).toEqual([3, 8])
    expect(roll.dropped).toBe(0)
    expect(roll.extra).toEqual([{ sides: 6, value: 4 }])
    expect(roll.total).toBe(12)
    expect(rollDamage('d6+2', -1, [], faces(6, 5, 2))).toMatchObject({ main: [5, 2], dropped: 0, total: 4 })
  })
  it('keeps the newest 50 rolls, newest first', () => {
    let history: RollResult[] = []
    for (let n = 0; n < 60; n++) history = addToHistory(history, { ...rollStat('STR', n, false, 0, () => 0), at: String(n) })
    expect(history).toHaveLength(50)
    expect(history[0].at).toBe('59')
    expect(history[49].at).toBe('10')
  })
})
