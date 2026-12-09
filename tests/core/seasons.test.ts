// Seasons Change (step 9.8): the summary's lines and what applying them does.
import { describe, expect, it } from 'vitest'
import { newSteading, type Steading } from '../../src/core/steading'
import { applySeasonChanges, eatAgain, fortunesToRoll, gainsFor, nextSeason, pickWinterConsequence, seasonBlocks, seasonChanges, winterDie, winterPicks, type SeasonOutcome } from '../../src/core/seasons'
import content from '../../src/content/book1/homefront-moves.json'

let n = 0
const newId = () => `n${++n}`
const steading = (update: Partial<Steading> = {}, stats: Partial<Steading['stats']> = {}): Steading => {
  const s = newSteading()
  return { ...s, ...update, stats: { ...s.stats, ...stats } }
}
const apply = (s: Steading, outcome: SeasonOutcome) => {
  const lines = seasonChanges(s, outcome)
  return { lines, after: applySeasonChanges(s, lines, new Set(lines.map((l) => l.id)), newId) }
}

describe('Seasons Change (9.8)', () => {
  it('has the six seasonal gains on the move, in both languages', () => {
    const move = content.entries.find((e) => e.id === 'move/seasons-change')!
    const gains = move.blocks.filter((b) => b.id.startsWith('gain-'))
    expect(gains.map((b) => b.id)).toEqual(['gain-population-boom', 'gain-tor-s-blessing', 'gain-unexpected-bounty', 'gain-trade-opportunity', 'gain-interesting-news', 'gain-valuable-insight'])
    for (const gain of gains) expect((gain as { text: { de?: string } }).text.de).toBeTruthy()
  })

  it('finds the book text it shows by the move block ids (review 2026-12-09, finding 15)', () => {
    const move = content.entries.find((e) => e.id === 'move/seasons-change')!
    const text = (id: string) => {
      const block = move.blocks.find((b) => b.id === id) as { text?: { en: string } } | undefined
      return (block?.text?.en ?? '').replace(/<[^>]+>/g, '')
    }
    expect(text(seasonBlocks.spring[0])).toMatch(/^When spring/)
    expect(text(seasonBlocks.summer[0])).toMatch(/^When the hot days of summer/)
    expect(text(seasonBlocks.autumn[0])).toMatch(/^When autumn/)
    expect(text(seasonBlocks.winter[0])).toMatch(/^When winter/)
    expect(text('text-8')).toMatch(/^When the harvest is complete/)
    // The four winter consequences, in the order of winterPicks.
    expect(winterPicks).toEqual(['population', 'resource', 'npc', 'pc'])
    expect(text('text-10')).toMatch(/^Reduce Population by 1/)
    expect(text('text-11')).toMatch(/important resource/)
    expect(text('text-12')).toMatch(/important NPC dies/)
    expect(text('text-13')).toMatch(/PC dies/)
  })

  it('suggests the next season and counts gains as the book does', () => {
    expect(nextSeason(undefined)).toBe('spring')
    expect(nextSeason('autumn')).toBe('winter')
    expect(nextSeason('winter')).toBe('spring')
    expect(gainsFor('spring', 'weak')).toBe(1)
    expect(gainsFor('summer', 'strong')).toBe(2)
    expect(gainsFor('autumn', 'miss')).toBe(0)
    expect(winterDie('hamlet')).toEqual({ count: 1, sides: 2 })
    expect(winterDie('town')).toEqual({ count: 2, sides: 6 })
  })

  it('summer: 1d4−1 Surplus, two gains applied, Fortunes back to +1', () => {
    const s = steading({ surplus: 2, season: 'spring' }, { fortunes: 2, population: 3 })
    const { lines, after } = apply(s, { season: 'summer', band: 'strong', gains: ['unexpected-bounty', 'population-boom'], summerDie: 3 })
    expect(after.surplus).toBe(5)
    expect(lines.find((l) => l.id === 'surplus')).toMatchObject({ parts: [{ key: 'summer', by: 2 }, { key: 'bounty', by: 1 }] })
    expect(after.stats.population).toBe(3) // max +3
    expect(after.stats.fortunes).toBe(1)
    expect(after.season).toBe('summer')
  })

  it('winter, short: harvest counted, Surplus to 0, Fortunes −1 for the roll, Population −1, a reminder for a 7–9', () => {
    const s = steading({ surplus: 1, season: 'autumn', seasonNotes: [{ id: 'old', kind: 'tor-s-blessing', season: 'autumn' }] }, { fortunes: 1, population: 2 })
    const outcome: SeasonOutcome = { season: 'winter', harvest: 1, eaten: 3, winterPick: 'population', band: 'weak', gains: [] }
    expect(fortunesToRoll(s, outcome)).toBe(0)
    const { lines, after } = apply(s, outcome)
    expect(after.surplus).toBe(0)
    expect(after.stats.population).toBe(1)
    expect(after.stats.fortunes).toBe(1)
    expect(lines.some((l) => l.id === 'fortunes')).toBe(false)
    expect(after.seasonNotes!.map((x) => x.kind)).toEqual(['winter-more'])
  })

  it('keeps the same line ids when worked out again, so an unticked reminder stays unticked (review finding 16)', () => {
    const s = steading({ surplus: 4 }, { fortunes: 1, population: 1 })
    const outcome = { season: 'summer', eaten: 0, band: 'strong', gains: ['trade-opportunity'] } as unknown as SeasonOutcome
    const first = seasonChanges(s, outcome).map((l) => l.id)
    const again = seasonChanges(s, { ...outcome, eaten: 2 }).map((l) => l.id)
    expect(first.filter((id) => id.startsWith('note:'))).toEqual(again.filter((id) => id.startsWith('note:')))
    const lines = seasonChanges(s, outcome)
    const note = lines.find((l) => l.id.startsWith('note:'))!
    const after = applySeasonChanges(s, lines, new Set(lines.map((l) => l.id).filter((id) => id !== note.id)), newId)
    expect(after.seasonNotes).toEqual([])
    const all = applySeasonChanges(s, lines, new Set(lines.map((l) => l.id)), newId)
    expect(all.seasonNotes![0].id).toMatch(/^n[0-9]+$/)
  })

  it('applies only the ticked lines', () => {
    const s = steading({ surplus: 4 }, { fortunes: 3, population: 1 })
    const lines = seasonChanges(s, { season: 'winter', eaten: 1, band: 'strong', gains: [] })
    const after = applySeasonChanges(s, lines, new Set(['surplus', 'season']), newId)
    expect(after.surplus).toBe(2) // 4 − (1 + Population 1)
    expect(after.stats.fortunes).toBe(3)
    expect(after.season).toBe('winter')
  })

  it("the winter's second meal and a consequence picked later", () => {
    const more = { id: 'm', kind: 'winter-more' as const, season: 'winter' as const }
    const short = eatAgain(steading({ surplus: 2, seasonNotes: [more] }, { population: 1, fortunes: 1 }), 2, 'm')
    expect(short).toMatchObject({ eaten: 3, short: true })
    expect(short.steading.surplus).toBe(0)
    expect(short.steading.stats.fortunes).toBe(0)
    expect(short.steading.seasonNotes).toEqual([{ ...more, kind: 'winter-pick' }])
    const enough = eatAgain(steading({ surplus: 5, seasonNotes: [more] }, { population: 1 }), 2, 'm')
    expect(enough.steading.surplus).toBe(2)
    expect(enough.steading.seasonNotes).toEqual([])
    const pick = { ...more, kind: 'winter-pick' as const }
    const fewer = pickWinterConsequence(steading({ seasonNotes: [pick] }, { population: -1 }), 'm', 'population')
    expect(fewer.stats.population).toBe(-1)
    expect(fewer.seasonNotes).toEqual([])
    expect(pickWinterConsequence(steading({ seasonNotes: [pick] }), 'm', 'npc').seasonNotes).toEqual([{ ...more, kind: 'npc' }])
  })
})
