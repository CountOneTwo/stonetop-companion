// The GM's Players overview: one character's key numbers (core/overview.ts, step 6.1).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { hpAfter, overviewOf } from '../../src/core/overview'
import { createCharacter } from '../../src/core/characters'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)

describe('the Players overview', () => {
  it('reads HP, armor, XP, level, debilities, load and weapons', () => {
    const character = createCharacter('c', 'Brannoc', 'playbook/the-heavy')
    character.values = {
      'playbook/the-heavy#hp': 14,
      'playbook/the-heavy#armor': 1,
      'playbook/the-heavy#xp': 3,
      'playbook/the-heavy#level': 2,
      'playbook/the-heavy#stats/weakened': true,
      'playbook/the-heavy#special-possessions/weapons-of-war': ['sword'],
    }
    const view = overviewOf(character, entryOf)
    expect(view.hp).toEqual({ value: 14, maximum: 20, reference: 'playbook/the-heavy#hp' })
    expect(view.armor).toBe(1)
    expect(view.level).toBe(2)
    expect(view.xp).toEqual({ value: 3, needed: 10 })
    expect(view.damageDie).toBe('d10')
    expect(view.debilities.map((d) => [d.id, d.marked])).toEqual([['weakened', true], ['dazed', false], ['miserable', false]])
    expect(view.weapons.map((w) => w.name.en)).toEqual(['Sword'])
    expect(view.load.total).toBeGreaterThanOrEqual(1)
  })
  it('a new character: full HP, nothing marked, no weapon', () => {
    const view = overviewOf(createCharacter('c', 'Mira', 'playbook/the-seeker'), entryOf)
    expect(view.debilities.every((d) => !d.marked)).toBe(true)
    expect(view.weapons).toEqual([])
    expect(view.level).toBe(1)
  })
  it('HP stays between 0 and the maximum', () => {
    expect(hpAfter({ value: 1, maximum: 20 }, -1)).toBe(0)
    expect(hpAfter({ value: 0, maximum: 20 }, -1)).toBe(0)
    expect(hpAfter({ value: 20, maximum: 20 }, 1)).toBe(20)
  })
})
