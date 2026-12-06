// Character creation step by step (CHARACTER_SHEET.md 3): steps from the playbook, what's open, pick for me.
import { describe, expect, it } from 'vitest'
import type { BlockValue, Entry, StartingMovesBlock } from '../../src/core/model'
import { creationSteps, namesIn, pickForMe, stepGaps, suggestedInserts, type CreationStep } from '../../src/core/creation'
import { statWarnings } from '../../src/core/ruleChecks'
import { isTaken } from '../../src/core/ruleChecks'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const playbooks = all.filter((e) => e.kind === 'playbook')
const heavy = entryOf('playbook/the-heavy')!
const steps = creationSteps(heavy)
const step = (title: string) => steps.find((s) => s.title?.en === title)!
/** A fixed sequence standing in for the dice. */
const seq = () => {
  let n = 0
  return () => ((n++ * 0.37) % 1)
}
const applied = (values: Record<string, BlockValue>, s: CreationStep, playbook = heavy) =>
  Object.fromEntries([...Object.entries(values), ...pickForMe(s, playbook, values, entryOf, seq())]) as Record<string, BlockValue>

describe('character creation', () => {
  it('takes its steps from the playbook’s headings, in book order', () => {
    expect(steps.map((s) => s.title?.en)).toEqual(['Background', 'Instinct', 'Appearance', 'Place of origin and name', 'Stats', 'Special possessions', 'Moves', 'A history of violence', 'Inserts', 'Introductions'])
    expect(steps[0].blocks[0].type).toBe('text') // the playbook's opening words come with the first step
    expect(steps.flatMap((s) => s.blocks).some((b) => b.type === 'track')).toBe(false)
  })
  it('every playbook has a Background, Stats and Moves step', () => {
    for (const playbook of playbooks) {
      const titles = creationSteps(playbook).map((s) => s.title?.en)
      expect(titles, playbook.id).toEqual(expect.arrayContaining(['Background', 'Stats', 'Moves']))
    }
  })
  it('says what is still open in a step', () => {
    expect(stepGaps(step('Background'), heavy, {}, entryOf)).toEqual([expect.objectContaining({ key: 'creation.gap.pick', picked: 0, pick: 1 })])
    expect(stepGaps(step('Stats'), heavy, {}, entryOf)).toEqual([{ key: 'creation.gap.stats', left: 6 }])
    expect(stepGaps(step('Place of origin and name'), heavy, {}, entryOf).map((g) => g.key)).toEqual(['creation.gap.pick', 'creation.gap.name'])
  })
  it('picks for me: options, the scores (a valid set), a name from the place of origin', () => {
    let values: Record<string, BlockValue> = {}
    for (const s of steps) values = applied(values, s)
    for (const s of steps.filter((s) => s.title?.en !== 'Introductions')) expect(stepGaps(s, heavy, values, entryOf), s.title?.en).toEqual([])
    expect(statWarnings(heavy, values, entryOf)).toEqual([])
    expect(typeof values['playbook/the-heavy#name']).toBe('string')
  })
  it('pick for me fills every playbook’s steps (but the introductions)', () => {
    for (const playbook of playbooks) {
      let values: Record<string, BlockValue> = {}
      const all = creationSteps(playbook)
      for (const s of all) values = applied(values, s, playbook)
      const open = all.filter((s) => s.title?.en !== 'Introductions').flatMap((s) => stepGaps(s, playbook, values, entryOf).map((g) => `${s.title?.en}: ${g.key}`))
      expect(open, playbook.id).toEqual([])
    }
  })
  it('picks the starting moves the book gives: the fixed ones and one of each OR', () => {
    const values = applied({}, step('Moves'))
    const start = heavy.blocks.find((b): b is StartingMovesBlock => b.type === 'starting-moves')!
    for (const id of start.moves) expect(isTaken(entryOf(id), values, heavy)).toBe(true)
    expect(start.oneOf![0].filter((id) => isTaken(entryOf(id), values, heavy))).toHaveLength(1)
  })
  it('never changes what is already picked', () => {
    const values = { 'playbook/the-heavy#background': ['blood-soaked-past'] }
    expect(pickForMe(step('Background'), heavy, values, entryOf, seq())).toEqual([])
  })
  it('reads a list of names, nothing else', () => {
    expect(namesIn('Aerona, Arthfael, Cadmor, Esyllt, Pedr, Rhonwen, Terrwen, or Trystan')).toHaveLength(8)
    expect(namesIn('Pick a name from the list below.')).toEqual([])
  })
  it('suggests the inserts the playbook or a taken move brings, until attached', () => {
    const ranger = entryOf('playbook/the-ranger')!
    const inserts = creationSteps(ranger).find((s) => s.id === 'inserts')!
    expect(suggestedInserts(ranger, {}, entryOf)).toEqual([])
    const bonded = applied({ 'playbook/the-ranger#background': ['beast-bonded'] }, creationSteps(ranger).find((s) => s.title?.en === 'Moves')!, ranger)
    expect(suggestedInserts(ranger, bonded, entryOf)).toEqual([{ insertId: 'insert/animal-companion', from: 'move/the-ranger/animal-companion' }])
    expect(stepGaps(inserts, ranger, bonded, entryOf, []).map((g) => g.ids)).toEqual([['insert/animal-companion']])
    expect(stepGaps(inserts, ranger, bonded, entryOf, ['insert/animal-companion'])).toEqual([])
    expect(suggestedInserts(entryOf('playbook/the-blessed')!, {}, entryOf).map((s) => s.insertId)).toEqual(['insert/initiates-of-danu'])
    const lightbearer = entryOf('playbook/the-lightbearer')!
    const started = applied({}, creationSteps(lightbearer).find((s) => s.title?.en === 'Moves')!, lightbearer)
    expect(suggestedInserts(lightbearer, started, entryOf).map((s) => s.insertId)).toEqual(['insert/invocations'])
  })
  it('the background’s moves count as starting moves', () => {
    const ranger = entryOf('playbook/the-ranger')!
    const moves = creationSteps(ranger).find((s) => s.title?.en === 'Moves')!
    const values = { 'playbook/the-ranger#background': ['wide-wanderer'] }
    expect(stepGaps(moves, ranger, values, entryOf).map((g) => g.key)).toContain('creation.gap.backgroundMoves')
    const after = applied(values, moves, ranger)
    expect(isTaken(entryOf('move/the-ranger/mental-map'), after, ranger)).toBe(true)
    expect(stepGaps(moves, ranger, after, entryOf)).toEqual([])
  })
})
