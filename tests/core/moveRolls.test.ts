// Rolling from a move (step 3.3): the results that go with a roll, the band's text, the stat used.
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { bandList, bandTexts, characterStat, holdSpend, resultsFor, rollOptions, rollName } from '../../src/core/moveRolls'
import { debilityReference, statReference, valueReference } from '../../src/core/sheet'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const entries = Object.values(files).flatMap((f) => f.entries)
const entry = (id: string) => entries.find((e) => e.id === id)!

describe('move rolls', () => {
  it('pairs each roll with the results after it', () => {
    const words = entry('arcanum/ineffable-words')
    const rolls = words.blocks.filter((b) => b.type === 'roll')
    expect(rolls).toHaveLength(2)
    expect(resultsFor(words, rolls[0].id)).not.toBe(resultsFor(words, rolls[1].id))
  })
  it("gives the band's text, with either way on a hit", () => {
    const results = resultsFor(entry('move/defy-danger'), 'roll')
    expect(bandTexts(results, 'strong')[0].en).toMatch(/pull it off/)
    expect(bandTexts(results, 'weak')[0].en).toMatch(/lesser success/)
    expect(bandTexts({ id: 'r', type: 'results', strongHit: { en: 'a' }, eitherWay: { en: 'b' } }, 'strong').map((t) => t.en)).toEqual(['a', 'b'])
    expect(bandTexts({ id: 'r', type: 'results', miss: { en: 'm' }, eitherWay: { en: 'b' } }, 'miss').map((t) => t.en)).toEqual(['m'])
    expect(bandList({ id: 'r', type: 'results', list: [{ en: 'q' }] }, 'miss')).toEqual([])
  })
  it('offers every stat a move names, and no stat where allowed', () => {
    expect(rollOptions({ id: 'r', type: 'roll', stats: ['STR', 'DEX'] })).toEqual(['STR', 'DEX'])
    expect(rollOptions({ id: 'r', type: 'roll', stats: ['CON'], allowNoStat: true })).toEqual(['CON', undefined])
  })
  it("reads the character's score and debility", () => {
    const heavy = entry('playbook/the-heavy')
    const stats = heavy.blocks.find((b) => b.type === 'stats')!
    const reference = valueReference(heavy.id, stats.id)
    const weakened = stats.type === 'stats' ? stats.debilities!.find((d) => d.stats.includes('STR'))! : undefined
    const values = { [statReference(reference, 'STR')]: 2, [debilityReference(reference, weakened!.id)]: true }
    expect(characterStat(heavy, values, 'STR')).toEqual({ score: 2, debility: true })
    expect(characterStat(heavy, values, 'INT')).toEqual({ score: undefined, debility: false })
  })
  it("finds a roll inside a background's text, named after the background", () => {
    const heavy = entry('playbook/the-heavy')
    expect(bandTexts(resultsFor(heavy, 'background/sheriff/roll'), 'strong').length).toBeGreaterThan(0)
    expect(rollName(heavy, 'background/sheriff/roll').en).toBe('Sheriff')
    expect(rollName(entry('move/defy-danger'), 'roll').en).toMatch(/defy danger/i)
  })

  it('says what the hold a hit gives can be spent on (Defend’s Readiness), not on a miss', () => {
    const defend = entry('move/defend')
    const strong = holdSpend(defend, 'roll', 'strong')!
    expect(strong.name.en).toBe('Readiness')
    expect(strong.amount).toBe(3)
    expect(strong.options.map((o) => o.en)).toContain('Halve an attack’s effect or damage'.replace('’', "'"))
    expect(strong.lostWhen?.en).toMatch(/lose any Readiness/)
    expect(holdSpend(defend, 'roll', 'weak')?.amount).toBe(1)
    expect(holdSpend(defend, 'roll', 'miss')).toBeUndefined()
    // A hold the book lists no spending for (Storm's Fury) shows nothing extra.
    expect(holdSpend(entry('move/storm-markings/storms-fury'), 'roll', 'strong')).toBeUndefined()
  })
})
