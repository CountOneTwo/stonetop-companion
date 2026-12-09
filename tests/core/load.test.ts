// What a character carries, the load level it comes to, the weapons among it; followers on the Sheet.
import { describe, expect, it } from 'vitest'
import type { BlockValue, Entry, TrackBlock } from '../../src/core/model'
import { carriedThings, isWeapon, loadLevel, prosperityOf, prosperityOptionId, rangesOf, takeableFromUndefined, totalLoad, smallItemsMarked, trackMaximum, withPiercing, withProsperitySums, withoutCircles, withSteadingProsperity } from '../../src/core/load'
import { blocksFor, sheetParts } from '../../src/core/sheet'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entry = (id: string) => all.find((e) => e.id === id)
const get = (id: string) => entry(id)!

function carry(playbook: string, values: Record<string, BlockValue>) {
  return carriedThings([get(playbook), get('insert/inventory')], values, entry)
}

describe('carried things and load', () => {
  it('counts a picked special possession with its ◇, also when ticked without the option above it', () => {
    const picked = { 'playbook/the-heavy#special-possessions': ['weapons-of-war'], 'playbook/the-heavy#special-possessions/weapons-of-war': ['sword', 'crossbow'] }
    expect(carry('playbook/the-heavy', picked).map((c) => c.name.en)).toEqual(['Sword', 'Crossbow'])
    expect(carry('playbook/the-heavy', { 'playbook/the-heavy#special-possessions/weapons-of-war': ['sword'] }).map((c) => c.name.en)).toEqual(['Sword'])
  })
  it('does not count what the book prints ticked under an option not picked', () => {
    // The Judge's symbol of authority is printed ticked; its own choice has nothing ticked by default.
    const unpicked = { 'playbook/the-judge#special-possessions': [] }
    expect(carry('playbook/the-judge', unpicked)).toEqual([])
  })
  it('counts the ◇ marked on Inventory items, the Undefined ◇ and the write-in lines', () => {
    const values = {
      'item/rope#item': 1,
      'item/maul#item': 2,
      'insert/inventory#undefined': 2,
      'insert/inventory#possessions': ['line-4'],
      'insert/inventory#possessions/line-4:text': 'Grandpa’s anvil',
    }
    const carried = carry('playbook/the-heavy', values)
    expect(totalLoad(carried)).toBe(1 + 2 + 2 + 2)
    expect(carried.find((c) => c.written)?.written).toBe('Grandpa’s anvil')
  })
  it('counts a small item as carried but without load', () => {
    const carried = carry('playbook/the-heavy', { 'item/knife-or-dagger#item': 1 })
    expect(carried.map((c) => [c.name.en, c.load, c.weapon])).toEqual([['Knife or dagger', 0, true]])
  })
  it('counts what the book prints ticked (the Ranger’s composite bow)', () => {
    expect(carry('playbook/the-ranger', {}).map((c) => [c.name.en, c.load])).toEqual([['Composite bow', 1]])
  })
  it('comes to the book’s load levels', () => {
    expect([0, 3, 4, 6, 7, 9, 10].map(loadLevel)).toEqual([0, 0, 1, 1, 2, 2, 3])
  })
})

describe('isWeapon', () => {
  it('knows weapons by a range tag or thrown in their tags', () => {
    expect(isWeapon('Sword, iron (close, +1 damage)')).toBe(true)
    expect(isWeapon('Javelins', 'a few, iron (<i>thrown</i>, <i>x</i> piercing)')).toBe(true)
  })
  it('leaves out lights and armor', () => {
    expect(isWeapon('Torch', '(lasts ~1 hour; <i>reach</i>, <i>area</i>, <i>dangerous</i>)')).toBe(false)
    expect(isWeapon('Shield', '(+1 armor, +1 Readiness on a 7+ to Defend)')).toBe(false)
  })
})

describe('sheetParts (followers on the Sheet tab)', () => {
  const initiates = get('insert/initiates-of-danu')
  const blocks = blocksFor(initiates, 'sheet')
  it('shows only the followers picked, each under its name', () => {
    const parts = sheetParts(initiates, blocks, { 'insert/initiates-of-danu#afon/picked': true, 'insert/initiates-of-danu#seren/picked': true })
    expect(parts.map((p) => p.name?.en)).toEqual(['Afon, a fellow initiate', 'Seren the Eldest'])
    expect(parts[0].blocks.every((b) => b.id.startsWith('afon/'))).toBe(true)
  })
  it('shows nothing before any is picked', () => {
    expect(sheetParts(initiates, blocks, {})).toEqual([])
  })
})

describe('takeableFromUndefined (Have What You Need)', () => {
  it('offers what was just marked, up to what Undefined holds', () => {
    expect(takeableFromUndefined(0, 2, 5)).toBe(2)
    expect(takeableFromUndefined(0, 2, 1)).toBe(1)
    expect(takeableFromUndefined(1, 2, 0)).toBe(0)
  })
  it('offers nothing when a mark is taken away', () => {
    expect(takeableFromUndefined(2, 1, 3)).toBe(0)
  })
})

describe('uses on the load card', () => {
  it('brings an item’s uses along, to tick off where it is listed', () => {
    const [supplies] = carry('playbook/the-heavy', { 'item/supplies#item': 1 })
    expect(supplies.tracks?.map((t) => [t.entryId, t.block.label.en, t.block.maximum])).toEqual([['item/supplies', 'Uses', 6]])
    expect(withoutCircles(supplies.details!).en).toBe('(4+Prosperity uses)')
  })
  it('strips the ○ from ammo printed among the tags', () => {
    expect(withoutCircles({ en: '(<i>near</i>, <i>x</i> piercing, ○ low ammo, ○ all out)' }).en).toBe('(<i>near</i>, <i>x</i> piercing, low ammo, all out)')
  })
  it('has nothing to tick for a thing without uses', () => {
    expect(carry('playbook/the-heavy', { 'item/rope#item': 1 })[0].tracks).toBeUndefined()
  })
})

describe('Inventory item groups', () => {
  const inventory = get('insert/inventory')
  const list = (id: string) => inventory.blocks.find((b) => b.id === id)
  it('heads each group the book sets apart, starting at an item in the list', () => {
    for (const id of ['items', 'small-items']) {
      const block = list(id)
      if (block?.type !== 'entry-list') throw new Error(id)
      expect(block.groups?.length).toBeGreaterThan(3)
      expect(block.groups?.[0].firstEntryId).toBe(block.entryIds[0])
      for (const group of block.groups ?? []) expect(block.entryIds).toContain(group.firstEntryId)
    }
  })
})

describe('Prosperity on the load card', () => {
  it('reads the Prosperity ticked on the Inventory', () => {
    expect(prosperityOf({})).toBeUndefined()
    expect(prosperityOf({ 'insert/inventory#prosperity': ['minus-1'] })).toBe(-1)
    expect(prosperityOf({ 'insert/inventory#prosperity': ['plus-2'] })).toBe(2)
  })
  it('puts the Prosperity in for x in "x piercing", at least 0', () => {
    const javelins = { en: 'a few, iron (<i>thrown</i>, <i>x</i> piercing, +1 damage)', de: 'Eisen (<i>Wurfwaffe</i>, <i>x</i> durchdringend)' }
    expect(withPiercing(javelins, 2)).toEqual({ en: 'a few, iron (<i>thrown</i>, 2 piercing, +1 damage)', de: 'Eisen (<i>Wurfwaffe</i>, 2 durchdringend)' })
    expect(withPiercing(javelins, -1).en).toContain('0 piercing')
    expect(withPiercing(javelins, undefined)).toBe(javelins)
    expect(withPiercing({ en: 'Composite bow (far, +1 damage, x piercing; low ammo)' }, 1).en).toBe('Composite bow (far, +1 damage, 1 piercing; low ammo)')
  })
})

describe('rangesOf (the range guide)', () => {
  it('reads the range tags in brackets, closest first', () => {
    expect(rangesOf('Crossbow', '(<i>far</i>, +1 damage, <i>reload</i>)')).toEqual(['far'])
    expect(rangesOf('Torch', '(lasts ~1 hour; <i>reach</i>, <i>area</i>)')).toEqual(['reach'])
    expect(rangesOf('Spear', 'iron (<i>close</i>, <i>thrown</i>, <i>x</i> piercing)')).toEqual(['close'])
    expect(rangesOf('Shield', '(+1 armor)')).toEqual([])
  })
})

describe('uses that follow the Prosperity (decided 2026-12-06)', () => {
  it('gives supplies 4+Prosperity boxes, the book’s 6 while none is ticked', () => {
    const supplies = entry('item/supplies')!
    const uses = supplies.blocks.find((b) => b.type === 'track')! as TrackBlock
    expect(trackMaximum(uses, {})).toBe(6)
    expect(trackMaximum(uses, { 'insert/inventory#prosperity': ['minus-1'] })).toBe(3)
    expect(trackMaximum(uses, { 'insert/inventory#prosperity': ['plus-3'] })).toBe(7)
  })
  it('gives the Crew 4+Prosperity uses for each of six', () => {
    const crew = JSON.stringify(entry('insert/crew'))
    expect(crew).toContain('"prosperityUses":{"base":4,"times":6}')
  })
  it('says how many 4+Prosperity is', () => {
    expect(withPiercing({ en: '(4+Prosperity uses)', de: '(4+Wohlstand Anwendungen)' }, 1)).toEqual({ en: '(4+Prosperity = 5 uses)', de: '(4+Wohlstand = 5 Anwendungen)' })
  })
})

describe('4+Prosperity in a sentence', () => {
  it('says the sum, once, and only with a Prosperity ticked', () => {
    expect(withProsperitySums('regain HP equal to 4+Prosperity.', 2)).toBe('regain HP equal to 4+Prosperity (= 6).')
    expect(withProsperitySums('markiere □ entsprechend 4+Wohlstand', -1)).toBe('markiere □ entsprechend 4+Wohlstand (= 3)')
    expect(withProsperitySums('(4+Prosperity = 6 uses)', 2)).toBe('(4+Prosperity = 6 uses)')
    expect(withProsperitySums('roll +Prosperity', 2)).toBe('roll +Prosperity')
    expect(withProsperitySums('4+Prosperity', undefined)).toBe('4+Prosperity')
  })
})

describe('small items and Outfit (decided 2026-12-06)', () => {
  it('gives Undefined small items 4+Prosperity boxes and counts every small item marked', () => {
    const inventory = entry('insert/inventory')!
    const row = inventory.blocks.find((b) => b.id === 'undefined-small') as TrackBlock
    expect(trackMaximum(row, { 'insert/inventory#prosperity': ['minus-1'] })).toBe(3)
    const smallItem = all.find((e) => e.kind === 'item' && e.blocks.some((b) => b.type === 'item' && b.small))!
    const values: Record<string, BlockValue> = {
      'insert/inventory#prosperity': ['plus-1'],
      'insert/inventory#undefined-small': 2,
      [`${smallItem.id}#item`]: 1,
    }
    expect(smallItemsMarked(inventory, values, entry)).toBe(3)
  })
})

describe('a track that grows on even levels', () => {
  it('holds 3 Stock, +1 per even level', () => {
    const stock = { id: 's', type: 'track', label: { en: 'Stock' }, style: 'boxes', maximum: 16, evenLevelUses: { base: 3 } } as const
    expect(trackMaximum(stock, {}, 1)).toBe(3)
    expect(trackMaximum(stock, {}, 4)).toBe(5)
    expect(trackMaximum(stock, {}, 5)).toBe(5)
  })
})

describe('Prosperity from the steading (9.7)', () => {
  it('sets the Inventory row from the steading, clamped to -1…+3', () => {
    expect(prosperityOptionId(2)).toBe('plus-2')
    expect(prosperityOptionId(-3)).toBe('minus-1')
    expect(prosperityOptionId(5)).toBe('plus-3')
    const ticked = { 'insert/inventory#prosperity': ['plus-0'] }
    expect(prosperityOf(withSteadingProsperity(ticked, 2))).toBe(2)
    expect(prosperityOf(withSteadingProsperity(ticked, undefined))).toBe(0)
    expect(prosperityOf(withSteadingProsperity({}, 1))).toBe(1)
  })
})
