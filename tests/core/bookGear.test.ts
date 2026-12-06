// The books' gear printed only in playbooks' and inserts' choices, as entries for the finder (core/bookGear.ts).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { bookGearEntries } from '../../src/core/bookGear'
import { FinderIndex } from '../../src/core/finder'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const gear = bookGearEntries(all)
const named = (name: string) => gear.filter((e) => e.name.en === name)

describe('gear from the playbooks', () => {
  it('the Sword once, from the Heavy and the Marshal', () => {
    const [sword] = named('Sword')
    expect(named('Sword')).toHaveLength(1)
    expect(sword).toMatchObject({ kind: 'item', name: { de: 'Schwert' } })
    expect(sword.blocks[0]).toMatchObject({ type: 'item', load: 1, details: { en: 'iron (<i>close</i>, +1 damage)' } })
    expect(sword.blocks[1]).toMatchObject({ type: 'text', text: { en: 'From: The Heavy, The Marshal' } })
  })
  it('leaves out what is an entry already', () => {
    expect(named('Shield')).toHaveLength(0)
    expect(named('Hatchet, iron')).toHaveLength(0)
    expect(gear.some((e) => /Red Scepter/.test(e.name.en))).toBe(false)
  })
  it('one entry per name', () => {
    expect(named('Composite bow')).toHaveLength(1)
    expect(named('Composite bow')[0].blocks[1]).toMatchObject({ text: { en: 'From: The Marshal, The Ranger' } })
  })
  it('ids are unique', () => {
    const ids = [...all.map((e) => e.id), ...gear.map((e) => e.id)]
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('the finder finds the Sword under Gear, in German too', () => {
    const index = new FinderIndex([...all, ...gear], 'de')
    expect(index.search('schwert', ['gear'])[0]?.entry.name.en).toBe('Sword')
  })
})
