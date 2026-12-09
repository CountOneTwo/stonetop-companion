// Moves and arcana that change a number (2026-12-09): taking them changes the derived number, untaking
// takes it off again, and the number names them. One test per rule (core/moveEffects.ts, statRaise.ts).
import { describe, expect, it } from 'vitest'
import type { BlockValue, CheckboxBlock, Entry, TrackBlock } from '../../src/core/model'
import {
  armor,
  breakdownLine,
  damageDie,
  holderOf,
  loadLimits,
  maxHp,
  moveEffects,
  rolledEffectFor,
  rolledReference,
  situationalEffects,
  stockFromMoves,
  trackMaximumWithMoves,
  type Holder,
} from '../../src/core/moveEffects'
import { loadLevel, loadLevelWithin } from '../../src/core/load'
import { lowerChanges, raisableStats, raiseChanges, statChangeOf } from '../../src/core/statRaise'
import { evenLevelExtras } from '../../src/core/levelUp'
import { statWarnings } from '../../src/core/ruleChecks'
import { keyNumbers } from '../../src/core/sheet'
import { overviewOf } from '../../src/core/overview'
import { createCharacter } from '../../src/core/characters'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries ?? [])
const entryOf = (id: string) => all.find((e) => e.id === id)
type Values = Record<string, BlockValue>
const holder = (values: Values, heldArcana?: string[]): Holder => ({ values, entryOf, heldArcana })
const apply = (values: Values, changes: [string, BlockValue | undefined][]) => Object.fromEntries([...Object.entries(values), ...changes]) as Values

describe('the effects table', () => {
  it('names only entries and boxes that exist in the content', () => {
    for (const effect of [...moveEffects, ...situationalEffects]) {
      const entry = entryOf(effect.entry)
      expect(entry, effect.entry).toBeDefined()
      if (effect.box) expect(entry!.blocks.some((b) => b.type === 'checkbox' && b.id === effect.box), `${effect.entry}#${effect.box}`).toBe(true)
    }
  })
})

describe('max HP', () => {
  it('Carved Out of Wood: +4, and gone again when unticked', () => {
    const taken = maxHp(20, holder({ 'move/the-heavy/carved-out-of-wood#taken': true }))
    expect(taken.value).toBe(24)
    expect(taken.sources.map((s) => [s.name.en, s.amount])).toEqual([['Carved Out of Wood', 4]])
    expect(maxHp(20, holder({ 'move/the-heavy/carved-out-of-wood#taken': false })).value).toBe(20)
  })
  it('Cut from Granite: another +2 (+6 in all with Carved Out of Wood)', () => {
    const b = maxHp(20, holder({ 'move/the-heavy/carved-out-of-wood#taken': true, 'move/the-heavy/cut-from-granite#taken': true }))
    expect(b.value).toBe(26)
    expect(breakdownLine(b, 'en')).toBe('20 + Carved Out of Wood 4 + Cut from Granite 2')
  })
  it('Potential for Greatness: +4 only for its max HP box', () => {
    const greatness = 'move/the-would-be-hero/potential-for-greatness'
    expect(maxHp(16, holder({ [`${greatness}#taken`]: true })).value).toBe(16)
    expect(maxHp(16, holder({ [`${greatness}#box-5`]: true })).value).toBe(20)
  })
  it('the Thrall’s changes: −2 each', () => {
    const values = { 'move/thrall/red-wrath#taken': true, 'move/thrall/child-of-the-deeps#taken': true }
    const b = maxHp(18, holder(values))
    expect(b.value).toBe(14)
    expect(breakdownLine(b, 'en')).toBe('18 − Child of the Deeps 2 − Red Wrath 2')
  })
  it('the Hungering Maw of Hlad’s consequence: −4, only while the ring is held', () => {
    const values = { 'arcanum/hungering-maw-of-hlad#consequence-4': true }
    expect(maxHp(18, holder(values, ['arcanum/hungering-maw-of-hlad'])).value).toBe(14)
    expect(maxHp(18, holder(values, [])).value).toBe(18)
  })
  it('the Redwood Effigy’s consequence: +4 max HP and +1 armor', () => {
    const h = holder({ 'arcanum/redwood-effigy#consequence-2': true })
    expect(maxHp(16, h).value).toBe(20)
    expect(armor(0, h).value).toBe(1)
  })
  it('The Flesh Is Like Clay: +2 max HP; its armor only as a hint (not against bronze)', () => {
    const h = holder({ 'arcanum/the-flesh-is-like-clay#box-gain-unholy-resilience-increas': true })
    expect(maxHp(16, h).value).toBe(18)
    expect(armor(0, h).value).toBe(0)
    expect(armor(0, h).hints.map((x) => x.en)).toEqual(['+1 armor against anything but bronze'])
  })
  it('the Twisted Spear’s last task: −the 1d4+1 rolled when ticked; nothing until the roll is entered', () => {
    expect(rolledEffectFor('arcanum/twisted-spear', 'task-5')).toEqual({ dice: '1d4+1', min: 2, max: 5 })
    expect(maxHp(18, holder({ 'arcanum/twisted-spear#task-5': true })).value).toBe(18)
    const b = maxHp(18, holder({ 'arcanum/twisted-spear#task-5': true, [rolledReference('arcanum/twisted-spear#task-5')]: 4 }))
    expect(b.value).toBe(14)
    expect(breakdownLine(b, 'en')).toBe('18 − Twisted Spear 4')
    expect(maxHp(18, holder({ 'arcanum/twisted-spear#task-5': false, 'arcanum/twisted-spear#task-5:rolled': 4 })).value).toBe(18)
  })
  it('the start screen and the GM overview use it too, and HP starts full at the new maximum', () => {
    const character = { ...createCharacter('c', 'Test', 'playbook/the-heavy'), values: { 'move/the-heavy/carved-out-of-wood#taken': true } }
    const playbook = entryOf('playbook/the-heavy')
    expect(keyNumbers(playbook, character.values, (printed) => maxHp(printed, holderOf(character, entryOf)).value)).toMatchObject({ hp: 24, maximumHp: 24 })
    expect(overviewOf(character, entryOf).hp).toMatchObject({ value: 24, maximum: 24 })
  })
})

describe('armor', () => {
  it('Cut from Granite: +1 on top of what is set by hand', () => {
    const b = armor(2, holder({ 'move/the-heavy/cut-from-granite#taken': true }))
    expect(b.value).toBe(3)
    expect(breakdownLine(b, 'en', 'set by hand')).toBe('2 (set by hand) + Cut from Granite 1')
  })
  it('the Hec’tumel Codex and the Staff of the Lidless Orb: +1 each from their consequence', () => {
    expect(armor(0, holder({ 'arcanum/hectumel-codex#consequence-2': true })).value).toBe(1)
    expect(armor(0, holder({ 'arcanum/staff-of-the-lidless-orb#consequence-3': true })).value).toBe(1)
  })
  it('Barkskin, A Candle Against the Dark, Undaunted: hints, never added', () => {
    for (const id of ['move/the-blessed/barkskin', 'move/the-lightbearer/a-candle-against-the-dark', 'move/the-would-be-hero/undaunted']) {
      const b = armor(1, holder({ [`${id}#taken`]: true }))
      expect(b.value, id).toBe(1)
      expect(b.hints, id).toHaveLength(1)
    }
  })
})

describe('damage die', () => {
  it('Potential for Greatness: d8, with the move named; a bigger die stays', () => {
    const h = holder({ 'move/the-would-be-hero/potential-for-greatness#box-6': true })
    expect(damageDie('d6', h)).toEqual({ die: 'd8', base: 'd6', source: { en: 'Potential for Greatness', de: entryOf('move/the-would-be-hero/potential-for-greatness')!.name.de } })
    expect(damageDie('d10', h).die).toBe('d10')
    expect(damageDie('d6', holder({})).die).toBe('d6')
  })
})

describe('load', () => {
  it('Pack Horse: light up to 4 ◇, normal up to 7, heavy up to 10', () => {
    const { limits, source } = loadLimits(holder({ 'move/the-ranger/pack-horse#taken': true }))
    expect(limits).toEqual([4, 7, 10])
    expect(source?.en).toBe('Pack Horse')
    expect([4, 7, 10, 11].map((n) => loadLevelWithin(n, limits))).toEqual([0, 1, 2, 3])
    expect([4, 7, 10].map((n) => loadLevel(n))).toEqual([1, 2, 3])
  })
})

describe('track sizes', () => {
  const blessed = entryOf('playbook/the-blessed')!
  const pouch = JSON.stringify(blessed.blocks)
  const stock = JSON.parse(pouch.slice(pouch.indexOf('{"id":"special-possessions/sacred-pouch-magical/stock"')).replace(/^(\{[^}]*\{[^}]*\}[^}]*\{[^}]*\}\}).*$/s, '$1')) as TrackBlock
  it('Big Magic: +2 Stock each time taken', () => {
    expect(stock.evenLevelUses).toBeDefined()
    expect(trackMaximumWithMoves(blessed.id, stock, 4, holder({}), 2)).toBe(4)
    expect(trackMaximumWithMoves(blessed.id, stock, 4, holder({ 'move/the-blessed/big-magic#taken': 2 }), 2)).toBe(8)
    expect(stockFromMoves(holder({ 'move/the-blessed/big-magic#taken': 1 }))).toBe(2)
    expect(evenLevelExtras(blessed, [], { 'move/the-blessed/big-magic#taken': 1 }, entryOf, 2).stock).toBe(6)
  })
  it('Greater Conduit: 1 Conduit box without it, 3 with it', () => {
    const effigy = entryOf('arcanum/redwood-effigy')!
    const conduit = effigy.blocks.find((b): b is TrackBlock => b.id === 'conduit' && b.type === 'track')!
    expect(trackMaximumWithMoves(effigy.id, conduit, 3, holder({}))).toBe(1)
    expect(trackMaximumWithMoves(effigy.id, conduit, 3, holder({ 'move/redwood-effigy/greater-conduit#taken': true }))).toBe(3)
  })
})

describe('stats changed by a box', () => {
  const hero = entryOf('playbook/the-would-be-hero')!
  const stats = hero.blocks.find((b) => b.type === 'stats')!
  const stat = (s: string) => `${hero.id}#${stats.id}/${s}`
  const box = (entry: Entry, id: string) => entry.blocks.find((b): b is CheckboxBlock => b.type === 'checkbox' && b.id === id)!
  it('Potential for Greatness: +1 to a stat, up to +2; unticking takes it off', () => {
    const greatness = entryOf('move/the-would-be-hero/potential-for-greatness')!
    expect(statChangeOf(greatness, box(greatness, 'box-1'))).toEqual({ step: 1, limit: 2 })
    expect(statChangeOf(greatness, box(greatness, 'box-5'))).toBeUndefined()
    // The Would-be Hero's scores: +1, +0, +0, +0, +0, −1.
    let values: Values = { [stat('STR')]: 1, [stat('DEX')]: 0, [stat('INT')]: 0, [stat('WIS')]: 0, [stat('CON')]: 0, [stat('CHA')]: -1 }
    expect(raisableStats(hero, { ...values, [stat('DEX')]: 2 }, statChangeOf(greatness, box(greatness, 'box-1'))!)).not.toContain('DEX')
    values = apply(values, raiseChanges(greatness, box(greatness, 'box-1'), hero, values, 'STR'))
    expect(values[stat('STR')]).toBe(2)
    // The stats check counts it: no warning that the scores aren't the playbook's.
    expect(statWarnings(hero, values, entryOf)).toEqual([])
    values = apply(values, lowerChanges(greatness, box(greatness, 'box-1'), hero, values))
    expect(values[stat('STR')]).toBe(1)
  })
  it('the Bittersweet Elixir: −1 to STR, DEX or CON; unticking gives it back', () => {
    const elixir = entryOf('arcanum/bittersweet-elixir')!
    const reduce = box(elixir, 'box-reduce-str-dex-or-con-by-1')
    let values: Values = { [stat('STR')]: 1, [stat('DEX')]: 0, [stat('INT')]: 0, [stat('WIS')]: 0, [stat('CON')]: 0, [stat('CHA')]: -1 }
    expect(raisableStats(hero, values, statChangeOf(elixir, reduce)!)).toEqual(['STR', 'DEX', 'CON'])
    expect(raisableStats(hero, { ...values, [stat('CON')]: -3 }, statChangeOf(elixir, reduce)!)).toEqual(['STR', 'DEX'])
    values = apply(values, raiseChanges(elixir, reduce, hero, values, 'DEX'))
    expect(values[stat('DEX')]).toBe(-1)
    expect(statWarnings(hero, values, entryOf).map((w) => w.key)).not.toContain('rules.stats')
    values = apply(values, lowerChanges(elixir, reduce, hero, values))
    expect(values[stat('DEX')]).toBe(0)
  })
})
