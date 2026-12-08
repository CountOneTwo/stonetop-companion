// Checks the rules for reading a character's values off the book blocks (src/core/sheet.ts).
import { describe, expect, it } from 'vitest'
import type { Block, ChoiceBlock, Entry, TrackBlock } from '../../src/core/model'
import {
  blankTextReference,
  blocksFor,
  choiceLabelsDrawn,
  hasShortOptions,
  pickCount,
  pickCounts,
  clampTrack,
  keyNumbers,
  pickedOptions,
  placeOf,
  repeatCopyPrefix,
  scoresLeft,
  timesTicked,
  toggleOption,
  trackShape,
  trackValue,
  valueReference,
  xpNeeded,
} from '../../src/core/sheet'

const label = { en: 'x' }
const pickOne: ChoiceBlock = { id: 'instinct', type: 'choice', label, pick: 1, options: [{ id: 'a', label }, { id: 'b', label }] }
const pickTwo: ChoiceBlock = { ...pickOne, pick: 2, options: [...pickOne.options, { id: 'c', label, startsChecked: true }] }
const hp: TrackBlock = { id: 'hp', type: 'track', label, style: 'number', maximum: 20 }
const level: TrackBlock = { id: 'level', type: 'track', label, style: 'number' }
const xp: TrackBlock = { id: 'xp', type: 'track', label, style: 'number' }

describe('references', () => {
  it('names a block, a blank line and a repeated copy', () => {
    expect(valueReference('playbook/the-heavy', 'hp')).toBe('playbook/the-heavy#hp')
    expect(blankTextReference('playbook/the-heavy#origin', 'write-in')).toBe('playbook/the-heavy#origin/write-in:text')
    expect(valueReference('insert/followers', 'name', repeatCopyPrefix('followers', 2))).toBe('insert/followers#followers[2]/name')
  })
})

describe('ticks and picks', () => {
  it('counts ticks; untouched boxes follow the book', () => {
    expect(timesTicked(undefined)).toBe(0)
    expect(timesTicked(undefined, true)).toBe(1)
    expect(timesTicked(false, true)).toBe(0)
    expect(timesTicked(2)).toBe(2)
  })

  it('a pick-1 choice replaces, a pick-2 choice adds and never blocks', () => {
    expect(toggleOption(['a'], 'b', pickOne)).toEqual(['b'])
    expect(toggleOption(['a'], 'a', pickOne)).toEqual([])
    expect(toggleOption(['a', 'b'], 'c', pickTwo)).toEqual(['a', 'b', 'c'])
  })

  it('untouched choices show what the book prints ticked', () => {
    expect(pickedOptions(undefined, pickTwo)).toEqual(['c'])
    expect(pickedOptions([], pickTwo)).toEqual([])
  })

  it('leaves out a pick of an option the content no longer has (the Initiates\' joined options, split 2026-12-08)', () => {
    expect(pickedOptions(['comes-and-goes-in-the-wood'], pickOne)).toEqual([])
    expect(pickedOptions(['gone', 'a'], pickTwo)).toEqual(['a'])
  })
})

describe('tracks', () => {
  it('HP starts full, level at 1, the rest at 0', () => {
    expect(trackValue(undefined, hp)).toBe(20)
    expect(trackValue(undefined, level)).toBe(1)
    expect(trackValue(undefined, xp)).toBe(0)
    expect(trackValue(7, hp)).toBe(7)
    expect(trackValue(undefined, { ...hp, id: 'afon/hp', maximum: 8 })).toBe(8)
  })
  it('draws uses, ammo, hours and Loyalty as ○, small items as □, other marks as ◇', () => {
    const boxes = (en: string, id = 'x'): TrackBlock => ({ id, type: 'track', label: { en }, style: 'boxes', maximum: 3 })
    expect(trackShape(boxes('Uses'))).toBe('circle')
    expect(trackShape(boxes('Hours'))).toBe('circle')
    expect(trackShape(boxes('Undefined small items', 'undefined-small'))).toBe('square')
    expect(trackShape(boxes('Undefined', 'undefined'))).toBe('diamond')
    expect(trackShape(boxes('Loyalty'))).toBe('circle')
    expect(trackShape(boxes('Marks'))).toBe('diamond')
  })

  it('keeps numbers between 0 and the maximum', () => {
    expect(clampTrack(-2, hp)).toBe(0)
    expect(clampTrack(25, hp)).toBe(20)
    expect(clampTrack(25, xp)).toBe(25)
  })

  it('XP to level up is 6 + 2 × level', () => {
    expect(xpNeeded(1)).toBe(8)
    expect(xpNeeded(3)).toBe(12)
  })
})

describe('stats', () => {
  it('offers the scores still free, each used once', () => {
    const scores = [2, 1, 1, 0, 0, -1]
    expect(scoresLeft(scores, [undefined, undefined])).toEqual([2, 1, 0, -1])
    expect(scoresLeft(scores, [2, 1, undefined])).toEqual([1, 0, -1])
    expect(scoresLeft(scores, [2, 1, 1, 0, 0, undefined])).toEqual([-1])
  })

  it('offers any score once all are given, or if none are printed', () => {
    expect(scoresLeft([2, 1], [2, 1])).toEqual([3, 2, 1, 0, -1, -2, -3])
    expect(scoresLeft(undefined, [])).toEqual([3, 2, 1, 0, -1, -2, -3])
  })
})

describe('which tab a block goes on', () => {
  const playbook: Entry = {
    id: 'playbook/test',
    kind: 'playbook',
    source: { type: 'custom' },
    name: label,
    tags: [],
    links: [],
    blocks: [
      { id: 'text', type: 'text', style: 'paragraph', text: label },
      pickOne,
      { ...pickTwo, id: 'special-possessions', addsToInventory: true },
      { id: 'stats', type: 'stats' },
      hp,
      level,
      { id: 'name', type: 'fill-in', label },
      { id: 'moves', type: 'entry-list', label, entryIds: ['move/a'] },
    ],
  }

  it('sorts stats and tracks to the Sheet, picks to Story or Gear, move lists to Moves', () => {
    expect(blocksFor(playbook, 'sheet').map((b) => b.id)).toEqual(['stats', 'hp', 'level'])
    expect(blocksFor(playbook, 'story').map((b) => b.id)).toEqual(['instinct', 'name'])
    expect(blocksFor(playbook, 'gear').map((b) => b.id)).toEqual(['special-possessions'])
    expect(blocksFor(playbook, 'moves').map((b) => b.id)).toEqual(['moves'])
    expect(placeOf(playbook.blocks[0])).toBe('none')
  })

  it('reads level and HP for the character card', () => {
    expect(keyNumbers(playbook, {})).toEqual({ level: 1, hp: 20, maximumHp: 20 })
    expect(keyNumbers(playbook, { 'playbook/test#hp': 12, 'playbook/test#level': 3 })).toEqual({ level: 3, hp: 12, maximumHp: 20 })
  })
})

describe('choiceLabelsDrawn', () => {
  const choice = (id: string, en: string): ChoiceBlock => ({ ...pickOne, id, label: { en } })
  const heading = (id: string, en: string): Block => ({ id, type: 'text', style: 'heading', text: { en } })
  it('draws a question the heading does not say', () => {
    const blocks = [heading('h', 'The Earth Mother'), choice('a', "Danu's shrine is..."), choice('b', 'What do the folk leave as offerings?')]
    expect([...choiceLabelsDrawn(blocks)]).toEqual(['a', 'b'])
  })
  it('leaves out a label the heading already says, with or without the count', () => {
    expect(choiceLabelsDrawn([heading('h', 'Background (Choose 1)'), choice('a', 'Background')]).size).toBe(0)
    expect(choiceLabelsDrawn([heading('h', 'Background Choose 1.'), choice('a', 'Background')]).size).toBe(0)
  })
  it('draws a run of lines with the same label once, and leaves out a bare count', () => {
    expect([...choiceLabelsDrawn([choice('a', 'Your pouch is...'), choice('b', 'Your pouch is...'), choice('c', 'Pick 1 on each line')])]).toEqual(['a'])
  })
  it('leaves out a label that repeats the option it belongs to', () => {
    expect(choiceLabelsDrawn([choice('a', 'Weapons of war')], 'Weapons of war').size).toBe(0)
  })
})

describe('pick 2–3', () => {
  const range: ChoiceBlock = { ...pickTwo, pick: 3, minimumPick: 2 }
  it('offers the numbers of a range, none for a fixed count or for lines to write on', () => {
    expect(pickCounts(range)).toEqual([2, 3])
    expect(pickCounts({ ...range, minimumPick: 0 })).toEqual([1, 2, 3])
    expect(pickCounts(pickTwo)).toEqual([])
    expect(pickCounts({ ...range, options: [{ id: 'w', label: { en: '___' }, blank: true }] })).toEqual([])
  })
  it('folds away after the number settled on, else after the most', () => {
    expect(pickCount(undefined, range)).toBe(3)
    expect(pickCount(2, range)).toBe(2)
    expect(pickCount(7, range)).toBe(3)
  })
  it('makes a choice settled on 1 behave like a radio button', () => {
    expect(toggleOption(['a'], 'b', range, 1)).toEqual(['b'])
    expect(toggleOption(['a'], 'b', range, 2)).toEqual(['a', 'b'])
  })
  it('puts short options side by side, not long ones or ones with text under them', () => {
    expect(hasShortOptions(pickOne)).toBe(true)
    expect(hasShortOptions({ ...pickOne, options: [{ id: 'w', label: { en: '___' }, blank: true }] })).toBe(false)
    expect(hasShortOptions({ ...pickOne, options: [{ id: 'a', label: { en: '... loved, well-used, dripping with offerings' } }] })).toBe(false)
    expect(hasShortOptions({ ...pickOne, options: [{ id: 'a', label, details: [{ id: 't', type: 'text', style: 'paragraph', text: label }] }] })).toBe(false)
  })
})
