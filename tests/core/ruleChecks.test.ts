// Rule checks (RULE_CHECKS.md): warnings for taken moves whose rules aren't met, and for stats.
import { describe, expect, it } from 'vitest'
import type { BlockValue, CheckboxBlock, Entry, StatKey } from '../../src/core/model'
import { boxWarnings, statWarnings } from '../../src/core/ruleChecks'
import { statReference, valueReference } from '../../src/core/sheet'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const get = (id: string) => entryOf(id)!
const boxOf = (id: string) => get(id).blocks[0] as CheckboxBlock
const tick = (id: string, times: BlockValue = true): Record<string, BlockValue> => ({ [valueReference(id, boxOf(id).id)]: times })

const heavy = get('playbook/the-heavy')
const level = (n: number) => ({ [valueReference(heavy.id, 'level')]: n })
const statsAt = valueReference(heavy.id, 'stats')
const stats = (scores: Partial<Record<StatKey, number>>) => Object.fromEntries(Object.entries(scores).map(([stat, v]) => [statReference(statsAt, stat as StatKey), v]))
const warnings = (id: string, values: Record<string, BlockValue>) => boxWarnings(get(id), boxOf(id), heavy, values, entryOf)

describe('rule checks', () => {
  it('says nothing about a move not taken', () => {
    expect(warnings('move/the-heavy/berserker', {})).toEqual([])
  })
  it('warns when a required move is missing, not once it is taken', () => {
    expect(warnings('move/the-heavy/berserker', tick('move/the-heavy/berserker'))).toEqual([{ key: 'rules.requires', ids: ['move/the-heavy/battle-joy'] }])
    expect(warnings('move/the-heavy/berserker', { ...tick('move/the-heavy/berserker'), ...tick('move/the-heavy/battle-joy') })).toEqual([])
  })
  it('warns below the level a move needs', () => {
    const values = { ...tick('move/the-heavy/cut-from-granite'), ...tick('move/the-heavy/carved-out-of-wood'), ...level(3) }
    expect(warnings('move/the-heavy/cut-from-granite', values)).toEqual([{ key: 'rules.level', level: 6, current: 3 }])
    expect(warnings('move/the-heavy/cut-from-granite', { ...values, ...level(6) })).toEqual([])
  })
  it('warns when a stat is too low', () => {
    expect(warnings('move/the-heavy/musclebound', { ...tick('move/the-heavy/musclebound'), ...stats({ STR: 1 }) })).toEqual([{ key: 'rules.stat', stat: 'STR', minimum: 2 }])
    expect(warnings('move/the-heavy/musclebound', { ...tick('move/the-heavy/musclebound'), ...stats({ STR: 2 }) })).toEqual([])
  })
  it('warns when a move and the one it replaces are both ticked', () => {
    const judge = get('playbook/the-judge')
    const rampart = 'move/the-judge/a-mighty-rampart'
    const values = { ...tick(rampart), ...tick('move/the-judge/bulwark'), [valueReference(judge.id, 'level')]: 6 }
    expect(boxWarnings(get(rampart), boxOf(rampart), judge, values, entryOf)).toEqual([{ key: 'rules.replaces', ids: ['move/the-judge/bulwark'] }])
  })
  it('accepts the playbook’s scores in any order, and raised by Improved Stat', () => {
    const start = { STR: 2, DEX: 1, INT: 1, WIS: 0, CON: 0, CHA: -1 }
    expect(statWarnings(heavy, stats(start), entryOf)).toEqual([])
    expect(statWarnings(heavy, stats({ ...start, STR: -1, CHA: 2 }), entryOf)).toEqual([])
    expect(statWarnings(heavy, stats({ ...start, WIS: 1 }), entryOf)).toEqual([{ key: 'rules.stats', count: 0 }])
    expect(statWarnings(heavy, { ...stats({ ...start, WIS: 1 }), ...tick('move/the-heavy/improved-stat', 1) }, entryOf)).toEqual([])
  })
  it('waits until all six stats have a score', () => {
    expect(statWarnings(heavy, stats({ STR: 3 }), entryOf)).toEqual([])
  })
  it('warns at +3 without Superior Stat', () => {
    const scores = stats({ STR: 3, DEX: 1, INT: 1, WIS: 0, CON: 0, CHA: -1 })
    expect(statWarnings(heavy, { ...scores, ...tick('move/the-heavy/improved-stat', 1) }, entryOf)).toEqual([{ key: 'rules.statsSuperior' }])
    expect(statWarnings(heavy, { ...scores, ...tick('move/the-heavy/superior-stat') }, entryOf)).toEqual([])
  })
})
