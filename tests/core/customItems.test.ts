// Gear written on a write-in line with its tags (core/customItems.ts, GEAR.md 3a).
import { describe, expect, it } from 'vitest'
import type { BlockValue, ChoiceBlock, Entry } from '../../src/core/model'
import { customItemChanges, customItemOf, detailsOf, gearCatalog, isGearLine, searchGear, tagsFromDetails } from '../../src/core/customItems'
import { carriedThings } from '../../src/core/load'
import { weaponsCarried } from '../../src/core/damage'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entry = (id: string) => all.find((e) => e.id === id)
const inventory = entry('insert/inventory')!
const heavy = entry('playbook/the-heavy')!
const possessions = inventory.blocks.find((b) => b.id === 'possessions') as ChoiceBlock

describe('gear lines', () => {
  it('knows the write-in lines meant for gear, not instinct or appearance', () => {
    const own = heavy.blocks.find((b) => b.id === 'special-possessions') as ChoiceBlock
    expect(possessions.options.filter((o) => isGearLine(possessions, o))).toHaveLength(8)
    expect(own.options.some((o) => isGearLine(own, o))).toBe(true)
    const instinct = heavy.blocks.find((b) => b.id === 'instinct') as ChoiceBlock
    expect(instinct.options.some((o) => isGearLine(instinct, o))).toBe(false)
  })
  it('stores an item and reads it back; clearing removes every part', () => {
    const line = 'insert/inventory#possessions/x'
    const values: Record<string, BlockValue> = {}
    for (const [at, value] of customItemChanges(line, { name: 'Boar spear', tags: ['close', 'thrown', '+1 damage'], uses: '3' }, false)) if (value !== undefined) values[at] = value
    expect(customItemOf(values, line)).toEqual({ name: 'Boar spear', tags: ['close', 'thrown', '+1 damage'], uses: '3' })
    expect(customItemChanges(line, undefined, false).every(([, value]) => value === undefined)).toBe(true)
  })
  it('prints its tags like the book, in both languages', () => {
    expect(detailsOf({ name: 'x', tags: ['close', 'x piercing'], uses: 'ammo' })).toEqual({
      en: '(<i>close</i>, x piercing, ○ low ammo, ○ all out)',
      de: '(<i>nah</i>, x durchdringend, ○ Munition knapp, ○ aufgebraucht)',
    })
  })
})

describe('a written-on line counts like a book item', () => {
  it('makes a weapon with its +damage, piercing and uses, at the line’s load', () => {
    const line = possessions.options.find((o) => isGearLine(possessions, o) && o.load === 2)!
    const reference = `insert/inventory#possessions`
    const values: Record<string, BlockValue> = { [reference]: [line.id] }
    for (const [at, value] of customItemChanges(`${reference}/${line.id}`, { name: 'Boar spear', tags: ['close', 'thrown', '+1 damage', 'x piercing'], uses: '2' }, false)) if (value !== undefined) values[at] = value
    const carried = carriedThings([inventory], values, entry)
    const spear = carried.find((c) => c.written === 'Boar spear')!
    expect(spear.load).toBe(2)
    expect(spear.weapon).toBe(true)
    expect(spear.tracks?.[0].block.maximum).toBe(2)
    expect(weaponsCarried(carried, 2).find((w) => w.name.en === 'Boar spear')).toMatchObject({ bonus: { flat: 1 }, piercing: 2 })
  })
  it('gives a playbook’s own possession the load chosen in the editor', () => {
    const own = heavy.blocks.find((b) => b.id === 'special-possessions') as ChoiceBlock
    const line = own.options.find((o) => isGearLine(own, o))!
    const reference = 'playbook/the-heavy#special-possessions'
    const values: Record<string, BlockValue> = { [reference]: [line.id] }
    for (const [at, value] of customItemChanges(`${reference}/${line.id}`, { name: 'Grandfather’s axe', tags: ['close', 'forceful'], load: 2 }, true)) if (value !== undefined) values[at] = value
    expect(carriedThings([heavy], values, entry).find((c) => c.written === 'Grandfather’s axe')?.load).toBe(2)
  })
})

describe('the books’ gear to start from', () => {
  it('reads tags and uses back from printed tags', () => {
    expect(tagsFromDetails('(<i>near</i>, <i>x</i> piercing, ○ low ammo, ○ all out)')).toEqual({ tags: ['near', 'x piercing'], uses: 'ammo' })
    expect(tagsFromDetails('(4+Prosperity uses ○○○○○○)')).toEqual({ tags: [], uses: 'prosperity' })
  })
  it('finds Inventory items, special possessions and the Crew’s gear by name', () => {
    const catalog = gearCatalog(all)
    expect(searchGear(catalog, 'spear', 'en').length).toBeGreaterThan(0)
    expect(searchGear(catalog, 'crossbow', 'en')[0]).toMatchObject({ load: expect.any(Number) })
    expect(searchGear(catalog, 'seil', 'de').length).toBeGreaterThan(0)
  })
})
