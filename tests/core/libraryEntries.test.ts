// Your library: templates, copies, editing helpers, library files (core/libraryEntries.ts, step 5.4).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import {
  categoryOf,
  copyEntry,
  itemDetails,
  itemParts,
  usesTrack,
  withCategory,
  customEntriesUsed,
  hasTranslation,
  LibraryFileError,
  makeLibraryFile,
  moveBlock,
  newBlocks,
  newFromTemplate,
  readLibraryFile,
  sortIncoming,
  templateKinds,
  writeText,
  type TemplateWords,
} from '../../src/core/libraryEntries'
import { arcanaCarried, arcanumMoves, hasHiddenSide, isMajorArcanum, shownName } from '../../src/core/arcana'
import { addInventoryItem, createCharacter } from '../../src/core/characters'
import { makeCharacterFile, readCharacterFile } from '../../src/core/characterFile'

const words: TemplateWords = {
  description: 'd', trigger: 'When you x, roll +STR.', strongHit: 's', weakHit: 'w', miss: 'm', looksLike: 'A glass eye',
  magical: 'magical', toUnlock: 'u', step: 'step', power: 'p', lastMark: 'l', mysteries: 'Mysteries', consequence: 'c',
}

describe('templates', () => {
  it('make custom entries of the right kind', () => {
    for (const template of templateKinds) {
      const entry = newFromTemplate(template, 'Thing', words)
      expect(entry.source).toEqual({ type: 'custom' })
      expect(entry.id).toMatch(new RegExp(`^${entry.kind}/custom-`))
      expect(new Set(entry.blocks.map((b) => b.id)).size).toBe(entry.blocks.length)
    }
  })
  it('a minor arcanum goes by what it looks like until revealed', () => {
    const entry = newFromTemplate('minor-arcanum', 'Eye of Truth', words)
    expect(hasHiddenSide(entry)).toBe(true)
    expect(isMajorArcanum(entry)).toBe(false)
    expect(shownName(entry, false).en).toBe('A glass eye')
    expect(shownName(entry, true).en).toBe('Eye of Truth')
  })
  it('a major arcanum has circles for its marks and a hidden side', () => {
    const entry = newFromTemplate('major-arcanum', 'Crown', words)
    expect(isMajorArcanum(entry)).toBe(true)
    expect(entry.blocks.find((b) => b.type === 'track')).toMatchObject({ shape: 'circle', maximum: 4 })
    expect(hasHiddenSide(entry)).toBe(true)
  })
  it('an arcanum held and kept on you counts its load', () => {
    const entry = newFromTemplate('minor-arcanum', 'Eye', words)
    const character = addInventoryItem(createCharacter('c', 'Mira', 'playbook/the-seeker'), entry.id, { equipped: true }).character
    expect(arcanaCarried(character.inventory, (id) => (id === entry.id ? entry : undefined))[0]).toMatchObject({ load: 1, name: { en: 'A glass eye' } })
  })
  it('a move rolls and has results', () => {
    const entry = newFromTemplate('move', 'Leap', words)
    expect(entry.blocks[0]).toMatchObject({ type: 'checkbox', label: { en: 'Leap' } })
    expect(entry.blocks.map((b) => b.type)).toContain('roll')
    expect(entry.blocks.map((b) => b.type)).toContain('results')
  })
  it('a rule added to an arcanum is not a move by itself', () => {
    const entry = newFromTemplate('major-arcanum', 'Crown', words)
    expect(arcanumMoves(entry, true, () => undefined)).toMatchObject({ moves: [], more: false })
  })
})

describe('copy and change', () => {
  it('copies with a new custom id and leaves the original alone', () => {
    const original: Entry = { id: 'item/rope', kind: 'item', source: { type: 'book', book: 'I', page: 3 }, name: { en: 'Rope', de: 'Seil' }, tags: [], links: [], blocks: [{ id: 'item', type: 'item', load: 1 }] }
    const copy = copyEntry(original)
    expect(copy.id).toMatch(/^item\/custom-/)
    expect(copy.source).toEqual({ type: 'custom' })
    expect(copy.name).toEqual({ en: 'Rope', de: 'Seil' })
    ;(copy.blocks[0] as { load: number }).load = 2
    expect((original.blocks[0] as { load: number }).load).toBe(1)
    expect(original.source.type).toBe('book')
  })
})

describe('editing', () => {
  it('a text is written once for both languages until translated', () => {
    expect(writeText({ en: 'a', de: 'b' }, 'c', 'en', false)).toEqual({ en: 'c' })
    expect(writeText({ en: 'a', de: 'b' }, 'c', 'en', true)).toEqual({ en: 'c', de: 'b' })
    expect(writeText({ en: 'a' }, 'c', 'de', true)).toEqual({ en: 'a', de: 'c' })
  })
  it('knows whether an entry has German of its own', () => {
    expect(hasTranslation(newFromTemplate('item', 'x', words))).toBe(false)
    expect(hasTranslation(newFromTemplate('major-arcanum', 'x', words))).toBe(true) // "Marks" / "Male"
  })
  it('moves blocks up and down, not past the ends', () => {
    const blocks = newFromTemplate('move', 'Leap', words).blocks
    expect(moveBlock(blocks, 1, -1).map((b) => b.id)).toEqual(['text-1', 'taken', 'roll', 'results'])
    expect(moveBlock(blocks, 0, -1)).toBe(blocks)
    expect(moveBlock(blocks, 3, 1)).toBe(blocks)
  })
  it('new blocks get free ids; a roll comes with results; an arcanum track is circles', () => {
    const entry = newFromTemplate('major-arcanum', 'Crown', words)
    const [paragraph] = newBlocks(entry, 'paragraph', { text: 't', box: 'b', track: 'k' })
    expect(entry.blocks.some((b) => b.id === paragraph.id)).toBe(false)
    expect(newBlocks(entry, 'roll', { text: 't', box: 'b', track: 'k' }).map((b) => b.type)).toEqual(['roll', 'results'])
    expect(newBlocks(entry, 'track', { text: 't', box: 'b', track: 'k' })[0]).toMatchObject({ shape: 'circle' })
  })
})

describe('library files', () => {
  it('round trip', () => {
    const entries = [newFromTemplate('item', 'Lamp', words), newFromTemplate('move', 'Leap', words)]
    expect(readLibraryFile(makeLibraryFile(entries))).toEqual(entries)
  })
  it('refuses what is not a library file', () => {
    const reason = (text: string) => {
      try {
        readLibraryFile(text)
      } catch (error) {
        return (error as LibraryFileError).reason
      }
    }
    expect(reason('{')).toBe('not-json')
    expect(reason('{"format":"stonetop-companion/characters"}')).toBe('not-a-library-file')
    expect(reason('{"format":"stonetop-companion/library","version":99,"entries":[]}')).toBe('newer-version')
    expect(reason('{"format":"stonetop-companion/library","version":1,"entries":[{"id":"x"}]}')).toBe('damaged')
  })
  it('sorts incoming entries into new, changed and the same', () => {
    const a = newFromTemplate('item', 'A', words)
    const b = newFromTemplate('item', 'B', words)
    const c = newFromTemplate('item', 'C', words)
    const here = new Map([a, b].map((e) => [e.id, e]))
    const result = sortIncoming([a, { ...b, name: { en: 'B2' } }, c], (id) => here.get(id))
    expect(result.same).toEqual([a])
    expect(result.changed.map((e) => e.name.en)).toEqual(['B2'])
    expect(result.added).toEqual([c])
  })
  it('a character file takes along the custom entries its characters use', () => {
    const arcanum = newFromTemplate('minor-arcanum', 'Eye', words)
    const unused = newFromTemplate('item', 'Lamp', words)
    const library = new Map([arcanum, unused].map((e) => [e.id, e]))
    const character = addInventoryItem(createCharacter('c', 'Mira', 'playbook/the-seeker'), arcanum.id).character
    const used = customEntriesUsed([character], (id) => library.get(id))
    expect(used).toEqual([arcanum])
    const read = readCharacterFile(makeCharacterFile([character], [], used))
    expect(read.library).toEqual([arcanum])
    expect(readCharacterFile(makeCharacterFile([character])).library).toEqual([])
  })
})

describe("an item's tags as chips", () => {
  it("takes a book item's printed tags apart", () => {
    expect(itemParts({ en: "iron (<i>close</i>, +1 damage)", de: "Eisen (<i>nah</i>, +1 Schaden)" })).toEqual({ before: { en: "iron", de: "Eisen" }, tags: ["close", "+1 damage"], uses: "", ownDe: [] })
    expect(itemParts({ en: "~25 ft", de: "~8 m" })).toEqual({ before: { en: "~25 ft", de: "~8 m" }, tags: [], uses: "", ownDe: [] })
    expect(itemParts({ en: "(<i>near</i>, <i>x</i> piercing, ○ low ammo, ○ all out)", de: "(<i>kurz</i>, <i>x</i> durchdringend, ○ Munition knapp, ○ aufgebraucht)" })).toEqual({ tags: ["near", "x piercing"], uses: "ammo", ownDe: [] })
    expect(itemParts({ en: "(lasts ~1 hour; <i>reach</i>)", de: "(hält ~1 Stunde; <i>Reichweite</i>)" }).ownDe).toEqual(["hält ~1 Stunde"])
  })
  it("prints them again in both languages", () => {
    expect(itemDetails({ before: { en: "iron", de: "Eisen" }, tags: ["close", "+1 damage"], uses: "", ownDe: [] }, true)).toEqual({ en: "iron (<i>close</i>, +1 damage)", de: "Eisen (<i>nah</i>, +1 Schaden)" })
    expect(itemDetails({ tags: ["warm"], uses: "3", ownDe: ["warm"] }, false)).toEqual({ en: "(warm, ○○○ uses)", de: "(warm, ○○○ Anwendungen)" })
    expect(itemDetails({ tags: ["lasts ~1 hour"], uses: "", ownDe: ["hält ~1 Stunde"] }, true)).toEqual({ en: "(lasts ~1 hour)", de: "(hält ~1 Stunde)" })
    expect(itemDetails({ tags: [], uses: "", ownDe: [] }, false)).toBeUndefined()
  })
  it("uses become the ○ to tick", () => {
    expect(usesTrack("uses", "ammo")).toMatchObject({ maximum: 2, label: { en: "Ammo" } })
    expect(usesTrack("uses", "prosperity")).toMatchObject({ maximum: 6, prosperityUses: { base: 4 } })
    expect(usesTrack("uses", "")).toBeUndefined()
  })
})

describe("category", () => {
  it("is picked instead of typed", () => {
    const item = newFromTemplate("item", "Lamp", words)
    expect(categoryOf(item)).toBe("gear")
    const small = withCategory(item, "small")
    expect(small.tags).toEqual(["small-item"])
    expect(small.blocks[0]).toMatchObject({ small: true, load: 0 })
    const back = withCategory(small, "gear")
    expect(back.tags).toEqual(["inventory-item"])
    expect(back.blocks[0]).toEqual(expect.not.objectContaining({ small: true }))
    expect(back.blocks[0]).toMatchObject({ load: 1 })
    const arcanum = newFromTemplate("minor-arcanum", "Eye", words)
    expect(categoryOf(withCategory(arcanum, "major"))).toBe("major")
    expect(withCategory(arcanum, "major").tags).toEqual(["major-arcanum"])
    expect(categoryOf(newFromTemplate("move", "Leap", words))).toBeUndefined()
  })
  it("a copy of the books' gear leaves out where it is printed", () => {
    const sword: Entry = { id: "item/book-gear-sword", kind: "item", source: { type: "book", book: "I", page: 113 }, name: { en: "Sword" }, tags: ["special-possession"], links: [], blocks: [{ id: "item", type: "item", load: 1 }, { id: "book-gear-from", type: "text", style: "hint", text: { en: "From: The Heavy" } }] }
    expect(copyEntry(sword).blocks.map((b) => b.id)).toEqual(["item"])
    expect(withCategory(copyEntry(sword), "gear").tags).toEqual(["inventory-item"])
  })
})
