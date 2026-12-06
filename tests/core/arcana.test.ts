// Arcana a character holds, and their hidden side (core/arcana.ts, step 5.3).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { arcanaCarried, arcanaHeld, arcanaToAdd, hasHiddenSide, isMajorArcanum, shownName, unknownName } from '../../src/core/arcana'
import { addInventoryItem, createCharacter, updateInventoryItem } from '../../src/core/characters'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book2/*-arcana.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entry = (id: string) => all.find((e) => e.id === id)
const arcana = all.filter((e) => e.kind === 'arcanum')
const minor = arcana.find((e) => !isMajorArcanum(e) && unknownName(e)?.en === 'A rusty steel blade')!
const major = entry('arcanum/azure-hand')!

describe('the hidden side', () => {
  it('every arcanum has one', () => {
    expect(arcana.length).toBe(82)
    expect(arcana.every(hasHiddenSide)).toBe(true)
  })
  it('a minor arcanum goes by what it looks like until revealed', () => {
    expect(minor).toBeDefined()
    expect(shownName(minor, false).en).toBe('A rusty steel blade')
    expect(shownName(minor, true).en).toBe(minor.name.en)
    expect(arcana.filter((e) => !isMajorArcanum(e)).every((e) => unknownName(e))).toBe(true)
  })
  it('a major arcanum keeps its name: only its mysteries are hidden', () => {
    expect(unknownName(major)).toBeUndefined()
    expect(shownName(major, false).en).toBe('Azure Hand')
  })
})

describe('a character holding arcana', () => {
  it('adds one unknown or already unlocked, and reveals it later', () => {
    let character = createCharacter('c', 'Mira', 'playbook/the-seeker')
    character = addInventoryItem(character, minor.id, { equipped: true }).character
    character = addInventoryItem(character, major.id, { equipped: false, revealed: true }).character
    const held = arcanaHeld(character.inventory, entry)
    expect(held.map((h) => [h.entry.id, !!h.item.revealed])).toEqual([[minor.id, false], [major.id, true]])
    character = updateInventoryItem(character, held[0].item.id, { revealed: true }).character
    expect(character.inventory[0].revealed).toBe(true)
  })
  it('counts only what is kept on the character toward load, under the name shown', () => {
    let character = createCharacter('c', 'Mira', 'playbook/the-seeker')
    character = addInventoryItem(character, minor.id, { equipped: true }).character
    character = addInventoryItem(character, major.id, { equipped: false }).character
    const carried = arcanaCarried(character.inventory, entry)
    expect(carried).toHaveLength(1)
    expect(carried[0]).toMatchObject({ name: { en: 'A rusty steel blade' }, weapon: true, details: { en: '(<i>close</i>, <i>crude</i>)' } })
    character = updateInventoryItem(character, character.inventory[0].id, { revealed: true }).character
    expect(arcanaCarried(character.inventory, entry)[0].details?.en).toContain('+1 damage, 1 piercing')
  })
  it('offers only the arcana not held yet', () => {
    const character = addInventoryItem(createCharacter('c', 'Mira', 'playbook/the-seeker'), major.id).character
    const offered = arcanaToAdd(all, character.inventory, 'en')
    expect(offered).toHaveLength(81)
    expect(offered.some((e) => e.id === major.id)).toBe(false)
  })
})

describe('the finder', () => {
  it('finds an arcanum by its true name without quoting the hidden side', async () => {
    const { FinderIndex } = await import('../../src/core/finder')
    const hit = new FinderIndex(all, 'en').search(minor.name.en).find((r) => r.entry.id === minor.id)
    expect(hit).toBeDefined()
    expect(hit!.snippet).not.toContain('piercing')
  })
})
