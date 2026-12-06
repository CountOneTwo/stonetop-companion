// A follower's HP, armor and damage worked out from its picks (src/core/companion.ts).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { followerStats } from '../../src/core/companion'
const english = (stats: ReturnType<typeof followerStats>) => stats && { ...stats, tags: stats.tags.map((t) => t.en) }

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book1/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const companion = all.find((e) => e.id === 'insert/animal-companion')!
const type = 'insert/animal-companion#type'
const traitsOf = (option: string) => `insert/animal-companion#${option}-traits`

describe('followerStats (Animal Companion)', () => {
  it('has nothing to show before a type is picked', () => {
    expect(followerStats(companion, {})).toBeUndefined()
  })
  it('starts from the type, with what the book prints ticked (the predator is fierce)', () => {
    const predator = 'predator-hound-wolf-cougar-drake'
    expect(english(followerStats(companion, { [type]: [predator] }))).toEqual({ hp: 8, armor: 0, damage: 'd8', tags: ['hand', 'grabby'] })
  })
  it('adds the traits picked', () => {
    const brute = 'brute-bear-boar-wolverine-aurochs-drake'
    const values = { [type]: [brute], [traitsOf(brute)]: ['tough', '1-armor-hide-scales-etc', 'damage-is-2-damage-forceful', 'large-4-hp-1-damage-close'] }
    expect(english(followerStats(companion, values))).toEqual({ hp: 16, armor: 1, damage: 'd6+3', tags: ['hand', 'forceful', 'close'] })
  })
  it('takes the improved damage die, piercing, and the steed’s own bonus', () => {
    const bird = 'bird-falcon-eagle-owl-buzzard-magpie'
    expect(followerStats(companion, { [type]: [bird], [traitsOf(bird)]: ['improved-damage-die-d6', '4-hp'] })).toMatchObject({ hp: 9, damage: 'd6' })
    const steed = 'steed-horse-mule'
    expect(english(followerStats(companion, { [type]: [steed], [traitsOf(steed)]: ['damage-is-2-damage-forceful'] }))).toMatchObject({ damage: 'd6+3', tags: ['hand', 'close', 'forceful'] })
    const predator = 'predator-hound-wolf-cougar-drake'
    const messy = followerStats(companion, { [type]: [predator], [traitsOf(predator)]: ['damage-is-messy-1-piercing'] })
    expect(english(messy)?.tags).toEqual(['hand', 'grabby', 'messy', '1 piercing'])
    expect(messy?.tags.map((t) => t.de)).toEqual(['Hand', 'packend', 'blutig', '1 durchdringend'])
  })
  it('adds Beast of Legend’s +4 HP and +1 armor', () => {
    const critter = 'critter-cat-fox-possum-raccoon-weasel'
    const values = { [type]: [critter], 'insert/animal-companion#each-time-you-take-beast-of-legend-pick-1': ['they-get-4-hp-and-1-armor'] }
    expect(followerStats(companion, values)).toMatchObject({ hp: 9, armor: 2 })
  })
})
