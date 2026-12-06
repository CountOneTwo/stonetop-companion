// Where extra damage comes from (core/damage.ts): Clash, taken moves, the playbook's picks, weapons.
import { describe, expect, it } from 'vitest'
import type { BlockValue, Entry } from '../../src/core/model'
import { bonusIn, damageBonuses } from '../../src/core/damage'
import { carriedThings } from '../../src/core/load'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const heavy = entryOf('playbook/the-heavy')!

describe('damage bonuses', () => {
  it('reads "+1d4 damage" and "+2 damage"', () => {
    expect(bonusIn('you deal +1d4 damage.')).toEqual({ sides: 4 })
    expect(bonusIn('iron (close, +1 damage)')).toEqual({ flat: 1 })
    expect(bonusIn('deal your damage')).toBeUndefined()
  })
  it('offers Clash to everyone, then the moves taken, the background and the weapons carried', () => {
    const values: Record<string, BlockValue> = {
      'playbook/the-heavy#background': ['blood-soaked-past'],
      'move/the-heavy/payback#taken': true,
      'playbook/the-heavy#special-possessions/weapons-of-war': ['sword'],
    }
    const carried = carriedThings([heavy], values, entryOf)
    const bonuses = damageBonuses(heavy, [], values, entryOf, carried)
    expect(bonuses.map((b) => [b.name.en, b.sides ?? `+${b.flat}`])).toEqual([
      ['Clash: strike hard', 6],
      ['Payback', 4],
      ['Blood-soaked Past', 4],
      ['Sword', '+1'],
    ])
    expect(bonuses[1].when?.en).toMatch(/harmed you or one of your allies/)
  })
  it('offers only Clash when nothing else is taken or carried', () => {
    expect(damageBonuses(heavy, [], {}, entryOf, []).map((b) => b.key)).toEqual(['clash'])
  })
})
