import { describe, expect, it } from 'vitest'
import { getEntry } from '../../src/content/library'
import { suggestedRange, addRange, armorOf, buildMonster, chooseType, damageOf, damageText, hpOf, newAnswers, reduceRange, stepsOf, tagsOf, togglePick, type MonsterAnswers } from '../../src/core/monsterMaking'
import { monsterTypes, rollMakingTable } from '../../src/core/monsterTypes'
import { opponentOf } from '../../src/core/opponents'

/** The book's own example: the Almtakers (Book I p. 392–402). */
function almtakers(): MonsterAnswers {
  const a = newAnswers()
  return {
    ...a,
    name: 'The Almtakers',
    organization: 'group',
    size: 'large',
    nature: ['fae'],
    notable: ['magical', 'organized'],
    hpExtras: ['tough'],
    armorBase: 4,
    armorExtras: ['skilled'],
    armorNote: { en: '2 vs. iron (hide, skill)' },
    attacks: [{ name: { en: 'Powerful blows' }, ranges: ['close', 'reach'], nature: [], extras: ['strong', 'notPhysical', 'abhors'] }],
    instinct: { en: 'to protect its master' },
    moves: [{ en: 'Lock eyes and teleport them away' }, { en: 'Act in tandem, without hesitation' }],
  }
}

describe('monster creation (step 6.5)', () => {
  it('works out the Almtakers as the book does', () => {
    const a = almtakers()
    expect(tagsOf(a)).toEqual(['group', 'large', 'fae', 'magical', 'organized'])
    expect(hpOf(a).value).toBe(14)
    const armor = armorOf(a)
    expect(armor.value).toBe(5)
    expect(armor.source.en).toBe('resilience, skill')
    const damage = damageOf(a, a.attacks[0]).value
    expect(damage).toMatchObject({ dice: 'd6', bonus: 3, advantage: 'disadvantage', tags: ['close', 'reach', 'forceful'] })
    expect(damageText(damage, false)).toBe('Powerful blows d6+3 w/disadvantage (<i>close</i>, <i>reach</i>, <i>forceful</i>)')
  })

  it('writes the entry in the book format, with stats the GM screen uses', () => {
    const entry = buildMonster(almtakers(), undefined)
    expect(entry.id).toMatch(/^monster\/custom-/)
    expect(entry.kind).toBe('monster')
    expect(entry.source.type).toBe('custom')
    const text = (id: string) => (entry.blocks.find((b) => b.id === id) as { text: { en: string; de?: string } }).text
    expect(text('tags').en).toBe('<i>Group</i>, <i>large</i>, <i>fae</i>, <i>magical</i>, <i>organized</i>')
    expect(text('tags').de).toContain('<i>Gruppe</i>')
    expect(text('hp-armor').en).toBe('<b>HP</b> 14; <b>Armor</b> 5 (resilience, skill), 2 vs. iron (hide, skill)')
    expect(text('instinct').en).toBe('<b>Instinct</b> to protect its master')
    const opponent = opponentOf(entry)
    expect(opponent.hp).toBe(14)
    expect(opponent.armor).toBe(5)
    expect(opponent.damage[0]).toMatchObject({ dice: 'd6', bonus: 3 })
    expect(opponent.moves?.map((m) => m.en)).toEqual(['Lock eyes and teleport them away', 'Act in tandem, without hesitation'])
    expect(opponent.instinct?.[0].en).toBe('to protect its master')
  })

  it('keeps hand-made numbers and the id when editing', () => {
    const a = { ...almtakers(), hp: 20, armor: 2 }
    expect(hpOf(a)).toMatchObject({ worked: 14, value: 20 })
    const entry = buildMonster(a, 'monster/custom-x')
    expect(entry.id).toBe('monster/custom-x')
    expect(entry.making.hp).toBe(20)
  })

  it('reduces and adds ranges', () => {
    expect(reduceRange(['close', 'reach'])).toEqual(['hand', 'close'])
    expect(reduceRange(['hand'])).toEqual(['hand'])
    expect(addRange(['close'])).toEqual(['close', 'reach'])
    expect(addRange(['far'])).toEqual(['near', 'far'])
  })

  it('size only suggests a range, it never changes it', () => {
    const a = { ...almtakers(), attacks: [{ name: { en: '' }, ranges: ['close' as const], nature: [], extras: [] }] }
    expect(damageOf(a, a.attacks[0]).value.tags).toEqual(['close'])
    expect(suggestedRange(a, a.attacks[0])).toEqual(['close', 'reach'])
    expect(suggestedRange(almtakers(), almtakers().attacks[0])).toEqual(['close', 'reach', 'near'])
    expect(suggestedRange({ ...a, size: 'human' }, a.attacks[0])).toBeUndefined()
    expect(suggestedRange({ ...a, size: 'small' }, { ...a.attacks[0], ranges: ['hand'] })).toBeUndefined()
    // Taken once, it is not suggested again; a type's book ranges count as taken.
    expect(suggestedRange(a, { ...a.attacks[0], ranges: ['close', 'reach'], rangeFor: 'large' })).toBeUndefined()
    const archon = chooseType(newAnswers(), monsterTypes(getEntry).find((t) => t.id === 'archon'))
    expect(suggestedRange(archon, archon.attacks[0])).toBeUndefined()
  })

  it('has a tiny horde with the book numbers', () => {
    const a = { ...newAnswers(), organization: 'horde' as const, size: 'tiny' as const }
    expect(hpOf(a).value).toBe(1)
    expect(armorOf(a).value).toBe(1)
    expect(damageOf(a, a.attacks[0]).value).toMatchObject({ dice: 'd6', bonus: -2, tags: ['close'] })
    expect(suggestedRange(a, a.attacks[0])).toEqual(['hand'])
  })

  it('quick mode has the four steps', () => {
    expect(stepsOf(newAnswers(true))).toEqual(['concept', 'hp', 'armor', 'damage'])
    expect(stepsOf(newAnswers())).toHaveLength(11)
  })
})

describe('Book II creation tables (step 6.5)', () => {
  const types = monsterTypes(getEntry)

  it('has every type with readable options', () => {
    expect(types.map((t) => t.id)).toEqual(['fae', 'deathless', 'fomoraij', 'infected', 'corrupted', 'thing', 'archon', 'incarnation'])
    for (const type of types) {
      expect(type.tables.length).toBeGreaterThan(0)
      for (const table of type.tables) {
        expect(table.heading.en).not.toBe('')
        for (const option of table.options) {
          expect(option.text.en, `${type.id} ${table.id} ${option.roll}`).not.toBe('')
          expect(option.text.de, `${type.id} ${table.id} ${option.roll}`).toBeTruthy()
        }
      }
    }
  })

  it('reads the archon options from the base archon entry', () => {
    const archon = types.find((t) => t.id === 'archon')!
    expect(archon.tables[0].options[0].text.en).toBe('To seek out and destroy')
  })

  it('a type fills in its base; a pick fills in and is taken back', () => {
    const fae = types.find((t) => t.id === 'fae')!
    let a = chooseType(newAnswers(), fae)
    expect(a.nature).toContain('fae')
    expect(a.armorBase).toBe(4)
    expect(a.armorNote.en).toBe('0 vs. iron')
    const huge = fae.tables.find((t) => t.id === 'size')!.options.find((o) => o.roll === '12')!
    a = togglePick(a, 'size', huge, true)
    expect(a.size).toBe('huge')
    const stealth = fae.tables.find((t) => t.id === 'talents')!.options.find((o) => o.roll === '9')!
    a = togglePick(a, 'talents', stealth, true)
    expect(a.notable).toContain('stealthy')
    expect(a.moves.map((m) => m.en)).toContain('Invisibility/camouflage/stealth')
    a = togglePick(a, 'talents', stealth, false)
    expect(a.notable).not.toContain('stealthy')
    expect(a.moves).toHaveLength(0)
  })

  it('switching type takes the old base and picks away, keeping what you changed', () => {
    const fae = types.find((t) => t.id === 'fae')!
    const archon = types.find((t) => t.id === 'archon')!
    const stealth = fae.tables.find((t) => t.id === 'talents')!.options.find((o) => o.roll === '9')!
    let a = togglePick(chooseType(newAnswers(), fae), 'talents', stealth, true)
    a = { ...a, notable: [...a.notable, 'hoarder'] }
    a = chooseType(a, archon, fae)
    expect(a.typeId).toBe('archon')
    expect(a.nature).not.toContain('fae')
    expect(a.notable).not.toContain('stealthy')
    expect(a.notable).toContain('hoarder')
    expect(a.moves).toHaveLength(0)
    expect(a.qualities.map((q) => q.en)).not.toContain('Fae nature (Book II, p. 98)')
    expect(a.armorNote.en).toBe('1 vs. black iron')
    expect(hpOf(a).value).toBe(23)
    a = chooseType(a, undefined, archon)
    expect(a).toMatchObject({ organization: 'group', size: 'human', armorBase: 0, nature: [], qualities: [] })
    expect(a.notable).toEqual(['hoarder'])
    expect(a.attacks[0]).toMatchObject({ ranges: ['close'], nature: [], extras: [] })
  })

  it('the base archon comes out with the book numbers', () => {
    const a = chooseType(newAnswers(), types.find((t) => t.id === 'archon'))
    expect(hpOf(a).value).toBe(23)
    expect(armorOf(a).value).toBe(5)
    expect(damageOf(a, a.attacks[0]).value).toMatchObject({ dice: 'd12', bonus: 3, advantage: 'advantage', tags: ['close', 'reach', 'forceful'] })
  })

  it('the typical Fomoraij comes out with the book numbers', () => {
    const a = chooseType(newAnswers(), types.find((t) => t.id === 'fomoraij'))
    expect(hpOf(a).value).toBe(26)
    expect(armorOf(a).value).toBe(4)
    expect(damageOf(a, a.attacks[0]).value).toMatchObject({ dice: 'd12', bonus: 3, tags: ['hand', 'close', 'forceful'] })
  })

  it('a corrupted being picks up +4 HP and armor 4 from unnatural resilience', () => {
    const type = types.find((t) => t.id === 'corrupted')!
    const resilience = type.tables.find((t) => t.id === 'gifts')!.options.find((o) => o.roll === '11')!
    const a = togglePick(chooseType(newAnswers(), type), 'gifts', resilience, true)
    expect(a.nature).toContain('corrupted')
    expect(hpOf(a).value).toBe(10)
    expect(armorOf(a).value).toBe(4)
  })

  it('rolls within a table, never more than it allows', () => {
    let seed = 1
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    for (const type of types) {
      for (const table of type.tables) {
        for (let i = 0; i < 30; i++) {
          const picked = rollMakingTable(table, random)
          expect(picked.length).toBeGreaterThan(0)
          expect(picked.length).toBeLessThanOrEqual(table.pick)
          for (const id of picked) expect(table.options.find((o) => o.id === id)?.rollTwice).toBeFalsy()
        }
      }
    }
  })
})
