// Where extra damage comes from (core/damage.ts): Clash, taken moves, the playbook's picks, weapons.
import { describe, expect, it } from 'vitest'
import type { BlockValue, Entry } from '../../src/core/model'
import { bonusIn, damageBonuses, piercingIn, weaponsCarried } from '../../src/core/damage'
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
  it('offers Clash to everyone, then the moves taken and the background', () => {
    const values: Record<string, BlockValue> = {
      'playbook/the-heavy#background': ['blood-soaked-past'],
      'move/the-heavy/payback#taken': true,
      'playbook/the-heavy#special-possessions/weapons-of-war': ['sword'],
    }
    const bonuses = damageBonuses(heavy, [], values, entryOf)
    expect(bonuses.map((b) => [b.name.en, b.sides ?? `+${b.flat}`])).toEqual([
      ['Clash: strike hard', 6],
      ['Payback', 4],
      ['Blood-soaked Past', 4],
    ])
    expect(bonuses[1].when?.en).toMatch(/harmed you or one of your allies/)
  })
  it('offers only Clash when nothing else is taken or carried', () => {
    expect(damageBonuses(heavy, [], {}, entryOf).map((b) => b.key)).toEqual(['clash'])
  })
})

describe('weapons carried', () => {
  it('reads piercing, x from the Prosperity (at least 0)', () => {
    expect(piercingIn('(<i>hand</i>, 1 piercing)', undefined)).toBe(1)
    expect(piercingIn('(<i>near</i>, <i>x</i> piercing)', 2)).toBe(2)
    expect(piercingIn('(<i>near</i>, <i>x</i> piercing)', -1)).toBe(0)
    expect(piercingIn('(<i>near</i>, <i>x</i> piercing)', undefined)).toBe('x')
    expect(piercingIn('(close, +1 damage)', 2)).toBeUndefined()
  })
  it('lists the weapons carried with their +damage and piercing', () => {
    const inventory = entryOf('insert/inventory')!
    const values: Record<string, BlockValue> = {
      'playbook/the-heavy#special-possessions/weapons-of-war': ['sword'],
      'insert/inventory#prosperity': ['plus-2'],
    }
    const bow = all.find((e) => e.kind === 'item' && /^Bow/.test(e.name.en) && JSON.stringify(e).includes('piercing'))
    expect(bow).toBeDefined()
    if (bow) {
      const box = bow.blocks.find((b) => b.type === 'item')!
      values[`${bow.id}#${box.id}`] = 1
    }
    const weapons = weaponsCarried(carriedThings([heavy, inventory], values, entryOf), 2)
    const sword = weapons.find((w) => w.name.en === 'Sword')
    expect(sword?.bonus).toEqual({ flat: 1 })
    if (bow) expect(weapons.find((w) => w.key === bow.id)?.piercing).toBe(2)
    expect(weapons.every((w) => !/x piercing/.test(w.tags?.en ?? ''))).toBe(true)
  })
})
