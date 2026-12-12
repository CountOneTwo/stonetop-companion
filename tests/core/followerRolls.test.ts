// Rolling a follower's damage and the followers on the GM's Players overview (2026-12-12, the user).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { followerAttack, followerCards, followersOf } from '../../src/core/followers'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const get = (id: string) => entryOf(id)!
const predator = 'predator-hound-wolf-cougar-drake'
const grip = { 'insert/animal-companion#type': [predator], 'insert/animal-companion#name': 'Grip', [`insert/animal-companion#${predator}-traits`]: ['fierce', '4-hp', 'keen-nosed'] }

describe('a follower’s attack', () => {
  it('rolls the companion’s worked-out die under its name', () => {
    const [card] = followerCards(get('insert/animal-companion'), grip, entryOf)
    expect(followerAttack(card)).toEqual({ die: 'd8', name: { en: 'Grip', de: 'Grip' } })
  })
  it('names an Initiate’s weapon', () => {
    const [afon] = followerCards(get('insert/initiates-of-danu'), { 'insert/initiates-of-danu#afon/picked': true }, entryOf)
    const attack = followerAttack(afon)
    expect(attack?.die).toBe('d6')
    expect(attack?.name.en).toBe('Afon, a fellow initiate: bronze hatchet')
  })
  it('reads the piercing in the damage tags', () => {
    const [card] = followerCards(get('insert/animal-companion'), grip, entryOf)
    expect(followerAttack({ ...card, damageTags: [{ en: 'messy' }, { en: '1 piercing' }] })?.piercing).toBe(1)
  })
  it('has nothing to roll without a damage die', () => {
    const [card] = followerCards(get('insert/animal-companion'), grip, entryOf)
    expect(followerAttack({ ...card, damage: undefined })).toBeUndefined()
  })
})

describe('followers on the overview', () => {
  it('lists the followers of every follower insert, with the HP to change', () => {
    const values = { ...grip, 'insert/animal-companion#hp': 7, 'insert/initiates-of-danu#afon/picked': true }
    const lines = followersOf(['insert/animal-companion', 'insert/initiates-of-danu', 'insert/inventory'], values, entryOf)
    expect(lines.map((l) => l.card.name.en)).toEqual(['Grip', 'Afon, a fellow initiate'])
    expect(lines[0].hp).toEqual({ reference: 'insert/animal-companion#hp', value: 7, maximum: 12 })
    expect(lines[1].hp?.maximum).toBe(8)
  })
  it('is empty without follower inserts', () => {
    expect(followersOf(['insert/inventory'], {}, entryOf)).toEqual([])
  })
})
