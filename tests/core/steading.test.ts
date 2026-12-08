import { describe, expect, it } from 'vitest'
import { completeSteading, groupMet, lineText, makeSteadingFile, markImprovementDone, newSteading, npcOccupation, readSteadingFile, requirementsMet, rollValue, steadingData, tickKey, toggleTick, statBreakdown, improvementState, effectSummary, linesToAdd } from '../../src/core/steading'

const improvement = (id: string) => steadingData.improvements.find((i) => i.id === id)!

describe('steading (step 8.3)', () => {
  it('shows the book tradesfolk in the language shown, a written occupation as written', () => {
    const [publican] = newSteading().residents
    expect(npcOccupation(publican, 'en')).toBe('publican')
    expect(npcOccupation(publican, 'de')).toBe('Wirtsleute')
    expect(npcOccupation({ ...publican, occupation: 'Brauerin' }, 'de')).toBe('Brauerin')
    expect(npcOccupation({ id: 'x', name: '', occupation: 'publican' }, 'de')).toBe('publican')
  })

  it('starts as the book prints it (Book I p. 154, 66–67)', () => {
    const s = newSteading()
    expect(s.size).toBe('village')
    expect(s.stats).toEqual({ fortunes: 1, population: 0, prosperity: 0, defenses: 0 })
    expect(s.surplus).toBe(1)
    expect(s.resources).toHaveLength(8)
    expect(s.fortifications).toHaveLength(5)
    expect(s.places.map((p) => lineText(p, steadingData.places, 'en'))).toEqual(['The Stone', 'The Granary', 'Public House & Stables', 'Cistern', 'Pavilion of the Gods', 'Watchtowers'])
    expect(s.residents.map((r) => r.occupation)).toEqual(['publican', 'smith', 'tanner', 'potter', 'midwife'])
  })

  it('has every text in both languages', () => {
    expect(steadingData.improvements).toHaveLength(17)
    const walk = (value: unknown, path: string): void => {
      if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`))
      else if (value && typeof value === 'object') {
        const o = value as Record<string, unknown>
        if (typeof o.en === 'string') expect(o.de, path).toBeTruthy()
        else for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`)
      }
    }
    walk(steadingData, 'steading')
  })

  it('prefills rolls, with Prosperity 1 lower while lacking', () => {
    const s = { ...newSteading(), stats: { fortunes: 2, population: 1, prosperity: 1, defenses: 0 } }
    expect(rollValue(s, 'Fortunes')).toEqual({ value: 2, lacking: false })
    expect(rollValue({ ...s, debilities: ['lacking'] }, 'Prosperity')).toEqual({ value: 0, lacking: true })
    expect(rollValue({ ...s, debilities: ['lacking'] }, 'Defenses').value).toBe(0)
  })

  it('counts requirements: some of a group, or all of it', () => {
    const housing = improvement('additional-housing')
    let progress = toggleTick(undefined, tickKey(0, 1))
    expect(groupMet(housing.requirements[0], 0, progress.ticks)).toBe(true)
    expect(requirementsMet(housing, progress)).toBe(false)
    progress = toggleTick(progress, tickKey(1, 0))
    expect(requirementsMet(housing, progress)).toBe(true)
    progress = toggleTick(progress, tickKey(1, 0))
    expect(requirementsMet(housing, progress)).toBe(false)
    const trades = improvement('expanded-trades')
    expect(groupMet(trades.requirements[1], 1, [tickKey(1, 0), tickKey(1, 2)])).toBe(false)
    expect(groupMet(trades.requirements[1], 1, [tickKey(1, 0), tickKey(1, 2), tickKey(1, 5)])).toBe(true)
  })

  it('marking an improvement done applies its stats and list lines; undoing takes them back', () => {
    let s = markImprovementDone(newSteading(), improvement('palisade'), true)
    expect(s.stats.fortunes).toBe(2)
    expect(s.fortifications.at(-1)?.label?.en).toBe('Palisade')
    expect(lineText(s.fortifications.at(-1)!, steadingData.fortifications, 'de')).toBe('Palisade')
    expect(s.improvements.palisade.done).toBe(true)
    s = markImprovementDone(s, improvement('palisade'), false)
    expect(s.stats.fortunes).toBe(1)
    expect(s.fortifications).toHaveLength(5)
    // Stats stay within -1..+3.
    const high = { ...newSteading(), stats: { fortunes: 3, population: 0, prosperity: 0, defenses: 0 } }
    expect(markImprovementDone(high, improvement('mill'), true).stats.fortunes).toBe(3)
    const town = markImprovementDone({ ...newSteading(), stats: { fortunes: 1, population: 3, prosperity: 0, defenses: 0 } }, improvement('township'), true)
    expect(town.size).toBe('town')
    expect(town.stats.population).toBe(0)
  })

  it('shares by file, and fills in what an older file lacks', () => {
    const s = { ...newSteading(), surplus: 5, notes: 'Harvest festival' }
    expect(readSteadingFile(makeSteadingFile('Test', s))).toEqual(s)
    expect(readSteadingFile('{"format":"something-else"}')).toBeUndefined()
    expect(readSteadingFile('not json')).toBeUndefined()
    expect(completeSteading({ surplus: 3 }).stats.fortunes).toBe(1)
  })

  it('explains a stat: start, improvements, by hand, the roll while lacking (step 8.5b)', () => {
    const palisade = steadingData.improvements.find((i) => i.id === 'palisade')!
    let st = markImprovementDone(newSteading(), palisade, true)
    st = { ...st, stats: { ...st.stats, fortunes: st.stats.fortunes + 1 } }
    const fortunes = statBreakdown(st, 'fortunes')
    expect(fortunes).toMatchObject({ value: 3, start: 1, byHand: 1 })
    expect(fortunes.improvements.map((i) => [i.id, i.by])).toEqual([['palisade', 1]])
    expect(statBreakdown({ ...st, debilities: ['lacking'] }, 'prosperity').roll).toBe(-1)
    const town = markImprovementDone(st, steadingData.improvements.find((i) => i.id === 'township')!, true)
    expect(statBreakdown(town, 'population')).toMatchObject({ start: 0, startReason: 'township', byHand: 0 })
  })

  it('sorts improvements by state and shortens their effect (step 8.5b)', () => {
    const st = { ...newSteading(), hiddenImprovements: ['market'], improvements: { inn: { ticks: ['0/0'] }, mill: { ticks: [], done: true } } }
    const state = (id: string) => improvementState(st, steadingData.improvements.find((i) => i.id === id)!)
    expect([state('mill'), state('inn'), state('market'), state('palisade')]).toEqual(['done', 'progress', 'hidden', 'new'])
    expect(effectSummary(steadingData.improvements.find((i) => i.id === 'additional-housing')!, 'en')).toBe('Increase Fortunes by 1 and add any new homes to the map.')
  })

  it('offers removed lines back: the book lines and those of improvements done (step 8.5b)', () => {
    const mill = steadingData.improvements.find((i) => i.id === 'mill')!
    const st = markImprovementDone(newSteading(), mill, true)
    const without = { ...st, resources: st.resources.filter((l) => l.id !== st.resources[0].id && l.id !== 'improvement-mill') }
    expect(linesToAdd(st, 'resources')).toEqual([])
    expect(linesToAdd(without, 'resources').map((l) => l.key ?? l.id)).toEqual([st.resources[0].key, 'improvement-mill'])
  })
})
