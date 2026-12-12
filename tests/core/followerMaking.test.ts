// The Followers insert by the book's recipe, and followers from arcana and moves (2026-12-12, the user).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { arcanumMoves } from '../../src/core/arcana'
import { createCharacter } from '../../src/core/characters'
import { addFollower, followerOffer, followersInsertId, hasFollowerFrom } from '../../src/core/followerMaking'
import { followerCards, followersOf, isFollowerSheet, recipeStatsAt } from '../../src/core/followers'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const get = (id: string) => entryOf(id)!
const followers = get(followersInsertId)
const shown = () => true
const P = 'insert/followers#followers[0]/'

describe('the Followers insert', () => {
  it('is the book’s recipe, without the play advice on the sheet’s back', () => {
    expect(followers.blocks).toHaveLength(1)
    const form = followers.blocks[0]
    expect(form.type === 'repeat' && form.blocks.map((b) => b.id)).toEqual(expect.arrayContaining(['useful-tags', 'problematic-tags', 'mixed-tags', 'hp-base', 'hp-extra', 'armor-base', 'armor-extra', 'damage-die', 'instinct', 'cost']))
    expect(JSON.stringify(followers)).not.toMatch(/Player's Agenda|Hold and spend/)
    expect(isFollowerSheet(followers)).toBe(true)
  })
  it('works out HP, armor and damage from what is picked, and says how', () => {
    const values = {
      'insert/followers#followers': 1,
      [`${P}name`]: 'Andras',
      [`${P}useful-tags`]: ['archer', 'observant'],
      [`${P}mixed-tags`]: ['eager'],
      [`${P}problematic-tags`]: ['rookie'],
      [`${P}hp-base`]: ['able-bodied'],
      [`${P}armor-base`]: ['leathers-or-thick-hide'],
      [`${P}armor-extra`]: ['they-bear-a-shield-or-similar'],
      [`${P}damage-die`]: ['can-defend-themselves'],
      [`${P}damage`]: 'bow (near)',
      [`${P}cost`]: ['other'],
      [`${P}cost/other:text`]: 'recognition',
    }
    const [card] = followerCards(followers, values, entryOf)
    expect(card.name.en).toBe('Andras')
    expect(card.tags.map((t) => t.en)).toEqual(['archer', 'observant', 'rookie', 'eager'])
    expect(card.hp?.maximum).toBe(6)
    expect(card.armor).toBe(2)
    expect(card.why?.armor.map((p) => p.amount)).toEqual([1, 1])
    expect(card.damage).toBe('d6')
    expect(card.weapons[0].en).toBe('bow')
    expect(card.damageTags[0].en).toBe('near')
    expect(card.cost?.en).toBe('recognition')
    expect(card.tags.find((t) => t.en === 'archer')?.de).toBe('Bogenschütze')
  })
  it('works out Max HP and Armor without a number to type, unless one is set by hand', () => {
    const values = { 'insert/followers#followers': 1, [`${P}hp-base`]: ['able-bodied'], [`${P}hp-extra`]: ['they-are-large'], [`${P}armor-base`]: ['leathers-or-thick-hide'] }
    const stats = recipeStatsAt(followers, values, 'followers[0]/')!
    expect(stats).toMatchObject({ maxHp: 10, armor: 1, hpByHand: false, armorByHand: false })
    expect(stats.hpWhy.map((p) => [p.name?.en, p.amount])).toEqual([['Able-bodied', 6], ['They are large', 4]])
    expect(recipeStatsAt(followers, { ...values, [`${P}max-hp`]: 8, [`${P}armor`]: '3' }, 'followers[0]/')).toMatchObject({ maxHp: 8, armor: 3, hpByHand: true, armorByHand: true })
    expect(recipeStatsAt(followers, values, '')).toBeUndefined()
  })
  it('takes range ticked and gear written: the weapon from the gear when none is written', () => {
    const values = {
      'insert/followers#followers': 1,
      [`${P}name`]: 'Bera',
      [`${P}range`]: ['close'],
      [`${P}follower-gear/line-1:text`]: 'Spear',
      [`${P}follower-gear/line-1:tags`]: ['close', 'thrown'],
      [`${P}follower-gear/line-2:text`]: 'Rope',
    }
    const [card] = followerCards(followers, values, entryOf)
    expect(card.weapons.map((w) => w.en)).toEqual(['Spear'])
    expect(card.damageTags.map((t) => t.en)).toEqual(['close', 'thrown'])
    expect(card.damageTags[1].de).toBe('Wurfwaffe')
    expect(card.gear?.map((g) => g.en)).toEqual(['Spear (close, thrown)', 'Rope'])
    // Written weapon and range together; the range not twice.
    const [written] = followerCards(followers, { ...values, [`${P}damage`]: 'bow (near, close)' }, entryOf)
    expect(written.damageTags.map((t) => t.en)).toEqual(['close', 'near'])
  })
  it('shows its followers on the GM overview, HP stored per follower', () => {
    const values = { 'insert/followers#followers': 2, [`${P}name`]: 'A', 'insert/followers#followers[1]/name': 'B', 'insert/followers#followers[1]/hp-base': ['tough-strong-hard'], 'insert/followers#followers[1]/hp': 4 }
    const lines = followersOf([followersInsertId], values, entryOf)
    expect(lines.map((l) => l.card.name.en)).toEqual(['A', 'B'])
    expect(lines[1].hp).toEqual({ reference: 'insert/followers#followers[1]/hp', value: 4, maximum: 9 })
  })
})

describe('a follower from an arcanum or a move', () => {
  const flute = get('arcanum/dancing-wind-spirit')
  it('offers the andalau once the flute’s side is known, with its printed stats', () => {
    expect(followerOffer(flute, (b) => !b.hidden, 'en')).toBeUndefined()
    const offer = followerOffer(flute, shown, 'en')!
    expect(offer).toMatchObject({ name: 'The Andalau of the Flute', hp: 8, armor: 0, instinct: 'to play and frolic', cost: 'entertainment', loyalty: 1, group: false })
    expect(offer.tags).toEqual(['Spirit', 'tiny', 'stealthy', 'mischievous'])
    expect(offer.damage).toBeUndefined()
    expect(offer.moves).toHaveLength(4)
    expect(followerOffer(flute, shown, 'de')).toMatchObject({ name: 'Der Andalau der Flöte', instinct: 'zu spielen und herumzutollen', cost: 'Unterhaltung' })
  })
  it('reads a group with its damage and special qualities (the mantle wraiths)', () => {
    const offer = followerOffer(get('arcanum/mantle-wraiths'), shown, 'en')!
    expect(offer).toMatchObject({ group: true, hp: 13, armor: 1, damage: 'life drain d8 (hand, ignores armor)', instinct: 'to run rampant' })
    expect(offer.notes).toEqual(expect.arrayContaining(['Special qualities: powerless in daylight']))
  })
  it('starts one with only a name where nothing is printed (Shared Souls)', () => {
    const offer = followerOffer(get('move/the-blessed/shared-souls'), shown, 'en')!
    expect(offer.name).toBe('Shared Souls')
    expect(offer.hp).toBeUndefined()
  })
  it('only on the rule card that gives it, among an arcanum’s rules', () => {
    const rules = arcanumMoves(flute, true, entryOf).rules
    expect(rules.filter((r) => followerOffer(r, shown, 'en'))).toHaveLength(1)
  })
  it('adds it to the Followers insert, attaching it, and then counts as added', () => {
    const character = createCharacter('c', 'Test', 'playbook/the-seeker')
    const changes = addFollower(character, followerOffer(flute, shown, 'en')!, 'From')
    const after = changes.at(-1)!.character
    expect(after.insertIds).toContain(followersInsertId)
    expect(hasFollowerFrom(after.values, flute.id)).toBe(true)
    const [card] = followerCards(followers, after.values, entryOf)
    expect(card).toMatchObject({ name: { en: 'The Andalau of the Flute' }, armor: 0, instinct: { en: 'to play and frolic' }, cost: { en: 'entertainment' } })
    expect(card.hp?.maximum).toBe(8)
    expect(after.values[`${P}loyalty`]).toBe(1)
    expect(after.values[`${P}notes`]).toMatch(/^From: /)
    // a second one goes in the next copy
    const again = addFollower(after, followerOffer(get('arcanum/mantle-wraiths'), shown, 'en')!, 'From').at(-1)!.character
    expect(followerCards(followers, again.values, entryOf).map((c) => c.name.en)).toEqual(['The Andalau of the Flute', 'Mantle wraiths'])
  })
})
