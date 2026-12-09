// Followers summed up for the Sheet tab, the Crew's own gear, Magnificent Specimen's extra picks.
import { describe, expect, it } from 'vitest'
import type { ChoiceBlock, Entry } from '../../src/core/model'
import { followerCards, isFollowerSheet } from '../../src/core/followers'
import { carriedThings, followersCarry, totalLoad } from '../../src/core/load'
import { isFolded, pickGroups, withExtraPicks } from '../../src/core/sheet'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const get = (id: string) => entryOf(id)!
const en = (list: { en: string }[]) => list.map((t) => t.en)

describe('follower cards', () => {
  it('knows the three follower sheets, not the plain Followers form', () => {
    expect(['insert/animal-companion', 'insert/initiates-of-danu', 'insert/crew'].every((id) => isFollowerSheet(get(id)))).toBe(true)
    expect(isFollowerSheet(get('insert/followers'))).toBe(false)
  })
  it('sums up the Animal Companion: name, numbers, traits that are tags', () => {
    const companion = get('insert/animal-companion')
    const predator = 'predator-hound-wolf-cougar-drake'
    const values = { 'insert/animal-companion#type': [predator], 'insert/animal-companion#name': 'Grip', [`insert/animal-companion#${predator}-traits`]: ['fierce', '4-hp', 'keen-nosed'] }
    const [card] = followerCards(companion, values, entryOf)
    expect(card.name.en).toBe('Grip')
    expect(card.hp?.maximum).toBe(12)
    expect([card.armor, card.damage]).toEqual([0, 'd8'])
    expect(en(card.tags)).toEqual(['fierce', 'keen-nosed'])
    expect(card.loyalty?.id).toBe('loyalty')
  })
  it('falls back to the type’s name, and shows nothing before a type is picked', () => {
    const companion = get('insert/animal-companion')
    expect(followerCards(companion, {}, entryOf)).toEqual([])
    expect(followerCards(companion, { 'insert/animal-companion#type': ['steed-horse-mule'] }, entryOf)[0].name).toEqual({ en: 'Steed', de: 'Reittier' })
  })
  it('sums up each Initiate marked, with weapon and tags as printed', () => {
    const [afon] = followerCards(get('insert/initiates-of-danu'), { 'insert/initiates-of-danu#afon/picked': true }, entryOf)
    expect(afon.name.en).toBe('Afon, a fellow initiate')
    expect([afon.armor, afon.damage, afon.hp?.maximum]).toEqual([2, 'd6', 8])
    expect(afon.weapons).toEqual([{ en: 'bronze hatchet', de: 'Bronzebeil' }])
    expect(en(afon.damageTags)).toEqual(['hand'])
    expect(en(afon.tags)).toEqual(['Fae-wise', 'devious', 'magical', 'self-sufficient', 'stealthy'])
    expect(afon.instinct).toEqual({ en: 'to act impulsively', de: expect.any(String) })
    expect(en(afon.moves)).toEqual(['Weave a minor glamor', 'Appear or disappear unexpectedly', 'Speak an uncomfortable truth'])
    expect(afon.rites).toBeUndefined()
    expect(afon.cost).toEqual({ en: 'wonder, joy', de: 'Staunen, Freude' })
  })
  it('shows the rites picked and the instinct picked', () => {
    const [afon] = followerCards(get('insert/initiates-of-danu'), { 'insert/initiates-of-danu#afon/picked': true, 'insert/initiates-of-danu#afon/line-4': ['moonlight'] }, entryOf)
    expect(afon.rites?.en).toBe('moonlight')
    const [crew] = followerCards(get('insert/crew'), { 'insert/crew#instinct': ['to-hew-to-tradition-and-superstition'] }, entryOf)
    expect(crew.instinct?.en).toBe('To hew to tradition and superstition')
    const [withCost] = followerCards(get('insert/crew'), { 'insert/crew#cost': ['merry-making-as-a-group'] }, entryOf)
    expect(withCost.cost?.en).toBe('Merry-making, as a group')
  })
  it('sums up the Crew: tags, armor and weapons from their own gear, their load, the individuals', () => {
    const crew = get('insert/crew')
    const values = {
      'insert/crew#tags': ['group', 'brave', 'warriors'],
      'insert/crew#inventory': ['spear-iron-close-thrown-x-piercing', 'shield-1-armor-1-readiness-on-a-7-to-defend', 'thick-hides-1-armor-warm'],
      'insert/crew#individuals': 1,
      'insert/crew#individuals[0]/name': ['eira'],
      'insert/crew#individuals[0]/tag': ['big'],
    }
    const [card] = followerCards(crew, values, entryOf)
    expect(en(card.tags)).toEqual(['group', 'brave', 'warriors'])
    expect([card.armor, card.damage, card.hp?.maximum, card.load]).toEqual([2, 'd6', 6, 5])
    expect(en(card.weapons)).toEqual(['Spear'])
    expect(card.individuals).toEqual([{ en: 'Eira (big)', de: 'Eira (groß)' }])
    // The ⓘ breakdown (step 10.6): each part adds up to the number shown.
    const why = card.why!
    const sum = (parts: { amount: number }[]) => parts.reduce((total, part) => total + part.amount, 0)
    expect([sum(why.hp), sum(why.armor), sum(why.load)]).toEqual([card.hp?.maximum, card.armor, card.load])
    expect(why.hp).toEqual([{ amount: 6 }])
    expect(why.armor.map((part) => part.name?.en ?? 'printed')).toEqual(['printed', 'Shield', 'Thick hides'])
    expect(why.damage).toEqual({ printed: 'd6', moves: [] })
  })
})

describe('the Crew’s gear is theirs', () => {
  it('does not count toward the Marshal’s load, but toward the Crew’s', () => {
    const crew = get('insert/crew')
    const values = { 'insert/crew#inventory': ['spear-iron-close-thrown-x-piercing', 'cloak-warm'] }
    expect(carriedThings([crew], values, entryOf)).toEqual([])
    expect(totalLoad(followersCarry(crew, values, entryOf))).toBe(2)
  })
})

describe('Magnificent Specimen', () => {
  const traits = get('insert/animal-companion').blocks
    .find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'type')!
    .options[0].details!.find((b): b is ChoiceBlock => b.type === 'choice')!
  const box = get('move/the-ranger/magnificent-specimen').blocks.find((b) => b.type === 'checkbox')!
  it('adds 2 trait picks each time it is taken', () => {
    expect(withExtraPicks(traits, {}, entryOf).pick).toBe(traits.pick)
    expect(withExtraPicks(traits, { [`move/the-ranger/magnificent-specimen#${box.id}`]: 1 }, entryOf).pick).toBe(traits.pick + 2)
    expect(withExtraPicks(traits, { [`move/the-ranger/magnificent-specimen#${box.id}`]: 2 }, entryOf).pick).toBe(traits.pick + 4)
  })
})

describe('picking 2 or 3 Initiates', () => {
  const initiates = get('insert/initiates-of-danu')
  const id = initiates.id
  const shown = (values: Record<string, true | number>) => {
    const groups = pickGroups(initiates.blocks, id, values)
    return ['enfys', 'afon', 'gwendyl', 'olwin', 'seren'].filter((name) => !initiates.blocks.some((b) => b.id.startsWith(name + '/') && isFolded(b, groups)))
  }
  it('folds the others away once 3 are marked, or 2 when the player settles on 2', () => {
    expect(shown({ [`${id}#afon/picked`]: true, [`${id}#seren/picked`]: true })).toHaveLength(5)
    expect(shown({ [`${id}#afon/picked`]: true, [`${id}#seren/picked`]: true, [`${id}#enfys/picked`]: true })).toEqual(['enfys', 'afon', 'seren'])
    expect(shown({ [`${id}#afon/picked`]: true, [`${id}#seren/picked`]: true, [`${id}#fellow-initiates:count`]: 2 })).toEqual(['afon', 'seren'])
  })
  it('folds the heading away too', () => {
    const groups = pickGroups(initiates.blocks, id, { [`${id}#afon/picked`]: true, [`${id}#seren/picked`]: true, [`${id}#fellow-initiates:count`]: 2 })
    expect(isFolded(initiates.blocks.find((b) => b.id === 'heading/enfys')!, groups)).toBe(true)
    expect(isFolded(initiates.blocks.find((b) => b.id === 'heading/afon')!, groups)).toBe(false)
  })
})

describe('the Initiates’ lines to pick', () => {
  const initiates = get('insert/initiates-of-danu')
  const line = (id: string) => initiates.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === id)!
  it('each line has a lead-in, and the options are split as printed (OQ 94 a, 2026-12-08)', () => {
    expect(line('enfys/line-2').label).toEqual({ en: 'Age', de: 'Alter' })
    expect(line('afon/line-4').label).toEqual({ en: 'Their rites', de: 'Ihre Riten' })
    expect(line('afon/line-2').options.map((o) => o.label)).toEqual([
      { en: 'comes and goes', de: 'kommt und geht' },
      { en: 'in the Wood', de: 'im Wald' },
      { en: 'a hut near town', de: 'eine Hütte nahe dem Dorf' },
    ])
    expect(line('gwendyl/line-2').options.map((o) => o.label.en)).toEqual(['a big family', 'has taken you in', 'lives alone'])
    expect(line('enfys/line-2').options.map((o) => o.label.de)).toEqual(['noch ein Kind', 'an der Schwelle', 'jung erwachsen'])
    expect(line('olwin/line-3').options[0].label).toEqual({ en: 'contrary', de: 'widerborstig' })
  })
})
