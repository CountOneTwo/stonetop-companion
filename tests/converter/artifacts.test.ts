// Artifacts and treasures from Book II's chapters as item entries (2026-12-12, the user).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { germanNameEnd, splitTagLine, splitTreasures, treasureParts } from '../../tools/converter/artifacts'
import artifacts from '../../src/content/book2/artifacts.json'
import lore from '../../src/content/book2/lore.json'

const entries = (artifacts as { entries: Entry[] }).entries
const named = (en: string) => entries.find((e) => e.name.en === en)!

describe('treasure lines', () => {
  it('cut the name at the first bracket or comma, the brackets dropped from what follows', () => {
    expect(treasureParts('A bezoar (swallow to cure any poison, Value 1)')).toEqual({ name: 'A bezoar', details: 'swallow to cure any poison, Value 1' })
    expect(treasureParts('A pouch of pink salt, good for cooking (Value 1)').name).toBe('A pouch of pink salt')
  })
  it('pass commas between adjectives when told to', () => {
    expect(treasureParts('Dried, hallucinogenic mushrooms (2d4 uses, Value 1)', 1).name).toBe('Dried, hallucinogenic mushrooms')
  })
  it('split two treasures printed on one line, the German at the same ◇', () => {
    const { en, de } = splitTreasures('A dagger (Value 2), useful against the undead ◇◇ Fine funerary goods (Value 2)', 'Ein Dolch (Wert 2), nützlich gegen Untote ◇◇ Feine Grabbeigaben (Wert 2)')
    expect(en).toHaveLength(2)
    expect(de[1]).toMatch(/^◇◇ Feine/)
  })
  it('leave a ◇ before a small letter in the line', () => {
    expect(splitTreasures('A helm set with a jewel of ◇ dark ice (Value 2)').en).toHaveLength(1)
  })
  it('end the German name about as far in as the English', () => {
    const en = 'A clue as to what keeps a ghost from moving on (a letter, a toy, etc.)'
    const de = 'Ein Hinweis darauf, was einen Geist am Weiterziehen hindert (ein Brief, ein Spielzeug usw.)'
    expect(de.slice(0, germanNameEnd(en, de, 0))).toBe('Ein Hinweis darauf, was einen Geist am Weiterziehen hindert')
  })
})

describe('artifact tag lines', () => {
  it('give back the text that ran into the last tag', () => {
    expect(splitTagLine('◇◇, <i>magical</i>, Blood A woolen flag hanging from a crossbar')).toEqual({ tags: '◇◇, <i>magical</i>, Blood', text: 'A woolen flag hanging from a crossbar' })
    expect(splitTagLine('<i>hand</i>, <i>magical</i>')).toEqual({ tags: '<i>hand</i>, <i>magical</i>' })
  })
})

describe('the converted entries', () => {
  it('has the named artifacts with their load, tags and text, in both languages', () => {
    const pennant = named('The Red Pennant')
    const box = pennant.blocks.find((b) => b.type === 'item')
    expect(box?.type === 'item' && box.load).toBe(2)
    expect(pennant.name.de).toBeTruthy()
    expect(pennant.tags).toContain('artifact')
    expect(pennant.blocks.some((b) => b.type === 'text' && b.text.en.startsWith('A woolen flag'))).toBe(true)
  })
  it('keeps artifacts that stay in place without an item box', () => {
    const urn = named('A large urn')
    expect(urn.tags).toContain('immobile')
    expect(urn.blocks.some((b) => b.type === 'item')).toBe(false)
  })
  it('takes no treasure that cannot be carried', () => {
    expect(entries.some((e) => /statue|menhirs|acre of forest|gnarled tree/i.test(e.name.en) && e.tags.includes('treasure'))).toBe(false)
  })
  it('counts ○ to tick as uses, not load', () => {
    const relics = named('Holy relics')
    const box = relics.blocks.find((b) => b.type === 'item')
    expect(box?.type === 'item' && box.load).toBe(0)
    expect(relics.blocks.find((b) => b.type === 'track')).toMatchObject({ maximum: 3 })
  })
  it('links each entry and its chapter both ways', () => {
    const chapters = (lore as { entries: Entry[] }).entries
    for (const entry of entries) expect(chapters.find((c) => c.id === entry.links[0])?.links).toContain(entry.id)
  })
})
