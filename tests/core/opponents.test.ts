import { describe, expect, it } from 'vitest'
import { bookEntries } from '../../src/content/library'
import type { Entry } from '../../src/core/model'
import { addOpponents, attackDice, attackIn, changeOpponent, copyOpponent, inOrder, opponentOf, quickOpponent, withSetup } from '../../src/core/opponents'
import { covers, monsterTables, optionText, rollTable, tableHeading } from '../../src/core/monsterOptions'
import { getEntry } from '../../src/content/library'

const monsters = [...bookEntries.values()].filter((e) => e.kind === 'monster')
const withStats = (test: (s: { baseHp?: number; damage?: unknown[] }) => boolean) =>
  monsters.find((m) => m.blocks.some((b) => b.type === 'stats' && test(b as never))) as Entry

describe('opponents (step 6.4)', () => {
  it('takes HP, armor and attacks from the monster', () => {
    const monster = withStats((s) => s.baseHp !== undefined && !!s.damage?.length)
    const stats = monster.blocks.find((b) => b.type === 'stats') as { baseHp: number; armor?: number; damage: unknown[] }
    const o = opponentOf(monster)
    expect(o.entryId).toBe(monster.id)
    expect(o.hp).toBe(stats.baseHp)
    expect(o.maximumHp).toBe(stats.baseHp)
    expect(o.armor).toBe(stats.armor ?? 0)
    expect(o.damage.slice(0, stats.damage.length)).toEqual(stats.damage)
    expect(o.damage[0]).not.toBe(stats.damage[0])
    expect(o.note).toBe('')
  })

  it('has no maximum when the book gives no HP', () => {
    const o = opponentOf(withStats((s) => s.baseHp === undefined))
    expect(o.hp).toBe(0)
    expect(o.maximumHp).toBeUndefined()
  })

  it('numbers several of the same monster, the first one already there becoming 1', () => {
    const monster = monsters[0]
    const one = addOpponents([], monster, 1)
    expect(one[0].number).toBeUndefined()
    const three = addOpponents(one, monster, 2)
    expect(three.map((o) => o.number)).toEqual([1, 2, 3])
    expect(three[0].id).toBe(one[0].id)
    const other = addOpponents(three, monsters[1], 1)
    expect(other[3].number).toBeUndefined()
    expect(addOpponents([], monster, 2).map((o) => o.number)).toEqual([1, 2])
  })

  it('makes a quick opponent of your own', () => {
    const o = quickOpponent('Bandit', 6, 1, ' d6 ')
    expect(o).toMatchObject({ name: { en: 'Bandit' }, hp: 6, maximumHp: 6, armor: 1, damage: [{ dice: 'd6', tags: [] }] })
    expect(o.entryId).toBeUndefined()
    expect(quickOpponent('Wolf', 3, 0, '').damage).toEqual([])
  })

  it('puts the defeated below, keeping the order added', () => {
    const [a, b, c] = ['A', 'B', 'C'].map((n) => quickOpponent(n, 3, 0, 'd6'))
    const fight = changeOpponent([a, b, c], a.id, { hp: 0 })
    expect(inOrder(fight).map((o) => o.name.en)).toEqual(['B', 'C', 'A'])
    expect(fight[1]).toBe(b)
  })

  it('writes an attack as rolled', () => {
    expect(attackDice({ dice: 'd8', tags: [] })).toBe('d8')
    expect(attackDice({ dice: 'd12', bonus: 5, tags: [] })).toBe('d12+5')
    expect(attackDice({ dice: 'd6', bonus: -1, tags: [] })).toBe('d6-1')
  })

  it('reads an attack from a move line, in both languages', () => {
    const a = attackIn({ en: '• Fling lightning, 1d10+3 damage (<i>far</i>, <i>forceful</i>, 3 piercing)', de: '• Schleudert Blitze, 1d10+3 Schaden (<i>fern</i>)' })
    expect(a).toEqual({ dice: '1d10', bonus: 3, piercing: 3, tags: ['far', 'forceful'], label: { en: 'Fling lightning', de: 'Schleudert Blitze' } })
    expect(attackIn({ en: 'Smother a prone foe with soil, leaves, wood (d8+1 damage, near, grabby)' })).toMatchObject({ dice: 'd8', bonus: 1, tags: ['near', 'grabby'], label: { en: 'Smother a prone foe with soil, leaves, wood' } })
    expect(attackIn({ en: 'Lose his temper, d10 damage w/advantage (hand)' })).toMatchObject({ advantage: 'advantage', tags: ['hand'] })
    expect(attackIn({ en: 'Eat just about anything' })).toBeUndefined()
  })

  it('shows instinct, moves and special qualities; a move with damage is an attack', () => {
    const rider = opponentOf(getEntry('monster/phantom-rider')!)
    expect(rider.instinct?.[0].en).toBe('to seek tribute, to lord over others')
    expect(rider.moves?.map((m) => m.en)).toContain('Flank and harry their foes')
    expect(rider.traits?.[0].en).toMatch(/^bound to their bones/)
    const drake = opponentOf(getEntry('monster/draventao')!)
    expect(drake.damage.map((d) => d.label?.en)).toEqual(['bite', 'Breath sticky fire'])
    expect(drake.moves?.some((m) => /Breath sticky/.test(m.en))).toBe(false)
    const servants = opponentOf(getEntry('monster/servants-of-daagon')!)
    expect(servants.moves?.map((m) => m.en)).not.toContain('See below')
  })

  it('every table points at real lines, its rolls covering the die once', () => {
    for (const [id, tables] of Object.entries(monsterTables)) {
      const entry = getEntry(id)!
      expect(entry, id).toBeDefined()
      for (const table of tables) {
        expect(tableHeading(entry, table).en.replace(/<[^>]+>/g, ''), `${id} ${table.id}`).toMatch(/^1d\d+ /)
        for (let n = 1; n <= table.die; n++) expect(table.options.filter((o) => covers(o.roll, n)).length, `${id} ${table.id} ${n}`).toBe(1)
        for (const option of table.options) {
          const text = optionText(entry, option)
          expect(text.en, `${id} ${option.id}`).not.toBe('')
          expect(text.de, `${id} ${option.id} de`).toBeTruthy()
          expect(text.en).not.toMatch(/^\d/)
        }
      }
    }
  })

  it("applies the Bhoka's picks to its numbers", () => {
    const bhoka = getEntry('monster/bhoka')!
    const plain = opponentOf(bhoka)
    expect(plain).toMatchObject({ hp: 16, armor: 1 })
    const set = opponentOf(bhoka, undefined, { instinct: ['hunger'], trait: ['huge'] })
    expect(set).toMatchObject({ hp: 20, maximumHp: 20, armor: 1 })
    expect(set.instinct?.map((i) => i.en)).toEqual(['to sate its never-ending hunger'])
    expect(set.damage[0]).toMatchObject({ dice: '1d10', bonus: 5, label: { en: 'talons' } })
    expect(set.damage.map((d) => d.label?.en)).toContain('Chomp off a limb and gulp it down')
    expect(set.moves?.map((m) => m.en)).toContain('Create a maelstrom of wind, sucking everything nearby towards its gaping maw (<i>near</i>, <i>area</i>, <i>reload</i>)')
    expect(opponentOf(bhoka, undefined, { trait: ['scales'] }).armor).toBe(3)
    const tongue = opponentOf(bhoka, undefined, { trait: ['tongue'] }).damage.at(-1)!
    expect(tongue).toMatchObject({ dice: '1d8', bonus: 1, tags: ['reach', 'grabby'] })
    expect(tongue.label?.en).toMatch(/^Lashing tongue/)
    expect(opponentOf(bhoka, undefined, { trait: ['wings'] }).traits?.map((t) => t.en)).toContain('Wings (can fly)')
  })

  it("sets up the Servants of Daagon's number and size", () => {
    const servants = getEntry('monster/servants-of-daagon')!
    const few = opponentOf(servants, undefined, { number: ['few'], size: ['horse'], traits: ['hide', 'claws'] })
    expect(few).toMatchObject({ hp: 10, maximumHp: 10, armor: 2 })
    expect(few.damage).toEqual([{ dice: 'd8', bonus: 2, tags: ['close', 'reach', 'messy'], piercing: 1 }])
    expect(opponentOf(servants, undefined, { number: ['many'], size: ['child'] }).damage[0].dice).toBe('d4')
  })

  it('rolls a table, "roll twice" giving two', () => {
    const bhoka = monsterTables['monster/bhoka'][0]
    const seq = [5 / 6, 0, 2 / 6]
    expect(rollTable(bhoka, () => seq.shift()!)).toEqual(['fear', 'hunger'])
    expect(rollTable(bhoka, () => 0.4)).toEqual(['hunger'])
  })

  it('copies one with its setup at full HP, numbered, right after it', () => {
    const bhoka = getEntry('monster/bhoka')!
    let fight = addOpponents([quickOpponent('Bandit', 6, 0, 'd6')], bhoka, 1, { trait: ['huge'] })
    fight = changeOpponent(fight, fight[1].id, { hp: 3, note: 'wounded' })
    fight = copyOpponent(fight, fight[1].id)
    expect(fight.map((o) => [o.name.en, o.number, o.hp, o.note])).toEqual([['Bandit', undefined, 6, ''], ['Bhoka', 1, 3, 'wounded'], ['Bhoka', 2, 20, '']])
    expect(fight[2].picks).toEqual({ trait: ['huge'] })
    expect(copyOpponent(fight, fight[0].id).map((o) => o.number)).toEqual([1, 2, 1, 2])
  })

  it('a new setup keeps the damage taken', () => {
    const bhoka = getEntry('monster/bhoka')!
    const hurt = { ...opponentOf(bhoka, 2), hp: 10, note: 'n' }
    const next = withSetup(hurt, opponentOf(bhoka, undefined, { trait: ['huge'] }))
    expect(next).toMatchObject({ id: hurt.id, number: 2, note: 'n', hp: 14, maximumHp: 20 })
  })
})
