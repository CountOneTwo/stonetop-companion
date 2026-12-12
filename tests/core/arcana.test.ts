// Arcana a character holds, and their hidden side (core/arcana.ts, step 5.3).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { arcanaCarried, arcanaHeld, arcanaToAdd, arcanumMoves, hasHiddenSide, isMajorArcanum, shownName, thingsHeld, unknownName } from '../../src/core/arcana'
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

describe('the boxes the arcana print (checked against Book II)', () => {
  const trackIn = (id: string, label: string) => entry(id)?.blocks.find((b) => b.type === 'track' && b.label.en === label)
  it('has the Red Scepter’s Charge apart from its Marks', () => {
    expect(trackIn('arcanum/red-scepter', 'Charge')).toMatchObject({ maximum: 3, label: { de: 'Ladung' } })
    expect(trackIn('arcanum/red-scepter', 'Marks')).toMatchObject({ maximum: 4 })
  })
  it('makes holds and counts tickable, on the right side', () => {
    expect(trackIn('arcanum/redwood-effigy', 'Conduit')).toMatchObject({ maximum: 3 })
    expect(trackIn('arcanum/norubas-ice-sphere', 'Acumen')).toMatchObject({ maximum: 2 })
    expect(trackIn('move/blood-quenched-sword/a-flickering-flame', 'Speed')).toMatchObject({ maximum: 3, hidden: true })
    expect(trackIn('arcanum/moonstone', 'hours')).toMatchObject({ maximum: 5, hidden: true })
    expect(trackIn('arcanum/bittersweet-elixir', 'youthful, mature, elderly')).toMatchObject({ maximum: 3 })
    expect(entry('arcanum/opening-the-way')!.blocks.find((b) => b.id === 'item-2/uses')).toMatchObject({ maximum: 12 })
    expect(entry('arcanum/mantle-wraiths')!.blocks.some((b) => b.type === 'track' && b.label.en === 'Loyalty')).toBe(true)
  })
  it('draws every arcanum track as ○, as printed, not as load’s ◇', async () => {
    const { trackShape } = await import('../../src/core/sheet')
    const tracks = all.flatMap((e) => e.blocks.filter((b) => b.type === 'track'))
    expect(tracks.length).toBeGreaterThan(60)
    expect(tracks.every((b) => b.type === 'track' && trackShape(b) === 'circle')).toBe(true)
  })
  it('reads the Thunderbolt Bow as a weapon with its ammo', () => {
    const bow = entry('arcanum/thunderbolt-bow')!
    expect(bow.blocks.find((b) => b.id === 'item-2')).toMatchObject({ type: 'item', load: 1, details: { en: expect.stringContaining('<i>far</i>') } })
    expect(trackIn('arcanum/thunderbolt-bow', 'plenty left, low ammo, all out')).toMatchObject({ maximum: 3 })
  })
  it('leaves no row of boxes in the text, only load marks', () => {
    const texts = all.flatMap((e) => e.blocks.flatMap((b) => [b.type === 'text' ? b.text.en : b.type === 'checkbox' ? b.label.en : '']))
    const rows = texts.filter((t) => /[◇○]{2,}/.test(t.replace(/<[^>]+>/g, '')))
    // "the intricate ◇◇ bronze helm", "it's ◇◇ at most": a thing's size in load.
    expect(rows.every((t) => /◇◇ (bronze|at most)/.test(t))).toBe(true)
  })
})

describe('an arcanum’s moves for the Moves tab', () => {
  const scepter = entry('arcanum/red-scepter')!
  it('a major arcanum: its front’s moves, its mysteries only once revealed', () => {
    const before = arcanumMoves(scepter, false, entry)
    expect(before.moves.map((m) => m.name.en)).toEqual(['Inflame'])
    expect(before.more).toBe(true)
    const after = arcanumMoves(scepter, true, entry)
    expect(after.moves.map((m) => m.name.en)).toEqual(expect.arrayContaining(['Inflame', 'Burning Hatred', 'Fanning the Flames']))
    expect(after.more).toBe(false)
  })
  it('a minor arcanum: each rule a card named by its trigger, the hidden side’s once revealed', () => {
    const sinkhole = entry('arcanum/aalz-galts-sudden-sinkhole')!
    const before = arcanumMoves(sinkhole, false, entry)
    expect(before).toMatchObject({ moves: [], more: true })
    expect(before.rules.map((r) => r.name.en)).toEqual(['Enter the dormitory'])
    const rules = arcanumMoves(sinkhole, true, entry).rules
    expect(rules.map((r) => r.name.en)).toEqual(['Enter the dormitory', 'Sing a rumbling note and focus your will upon a point of earth or stone'])
    expect(rules[1].blocks.some((b) => b.type === 'roll')).toBe(true)
    expect(rules[1].id).toBe(`${sinkhole.id}#rule-2`)
  })
  it('keeps a hold’s boxes with its rule (Noruba’s Acumen)', () => {
    const rules = arcanumMoves(entry('arcanum/norubas-ice-sphere')!, false, entry).rules
    const gaze = rules.find((r) => r.blocks.some((b) => b.id === 'acumen'))!
    // its trigger stands before the roll: "When you gaze deeply into the Ice Sphere …"
    expect(gaze.blocks[0].type === 'text' && gaze.blocks[0].text.en).toMatch(/^When you <b><i>gaze deeply/)
    expect(gaze.blocks.some((b) => b.id === 'marks')).toBe(true)
  })
  it('has the cracked flute’s practice, unlock and dance (2026-12-12, the user)', () => {
    const flute = entry('arcanum/dancing-wind-spirit')!
    const before = arcanumMoves(flute, false, entry).rules
    expect(before).toHaveLength(2)
    expect(before[0].blocks.map((b) => b.type)).toEqual(expect.arrayContaining(['roll', 'results', 'track']))
    expect(before[0].name.de).toBeTruthy()
    const after = arcanumMoves(flute, true, entry).rules
    expect(after).toHaveLength(3)
    expect(after[2].blocks.some((b) => b.type === 'stats')).toBe(false)
  })
})

describe('consequences printed with several boxes (Book II p. 541–575, checked 2026-12-07)', () => {
  it('can be marked as often as the book prints boxes', () => {
    const boxes = (id: string, block: string) => (entry(id)?.blocks.find((b) => b.id === block) as { timesTakeable?: number } | undefined)?.timesTakeable ?? 1
    const printed: [string, string, number][] = [
      ['arcanum/blood-quenched-sword', 'consequence-1', 3], ['arcanum/azure-hand', 'consequence-1', 3], ['arcanum/azure-hand', 'consequence-2', 1],
      ['arcanum/demonhide-cloak', 'consequence-1', 2], ['arcanum/demonhide-cloak', 'consequence-2', 2], ['arcanum/hungering-maw-of-hlad', 'consequence-1', 3],
      ['arcanum/ineffable-words', 'consequence-1', 3], ['arcanum/ineffable-words', 'consequence-2', 2], ['arcanum/ring-of-daagon', 'consequence-5', 3],
      ['arcanum/staff-of-the-lidless-orb', 'consequence-7', 3], ['arcanum/storm-markings', 'consequence-1', 3], ['arcanum/storm-markings', 'consequence-2', 2],
      ['arcanum/whispering-rocks', 'consequence-2', 3],
    ]
    for (const [id, block, times] of printed) expect(boxes(id, block), `${id} ${block}`).toBe(times)
  })
})

describe('artifacts and treasures carried (2026-12-12)', () => {
  const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book2/*.json', { eager: true, import: 'default' })
  const book = Object.values(files).flatMap((f) => f.entries)
  const of = (id: string) => book.find((e) => e.id === id)
  const mask = book.find((e) => e.name.en === 'A wooden mask')!
  it('are offered with the arcana and counted when kept on you', () => {
    expect(arcanaToAdd(book, [], 'en').some((e) => e.id === mask.id)).toBe(true)
    const inventory = [{ id: 'x', entryId: mask.id, equipped: true, usesMarked: 0 }]
    expect(thingsHeld(inventory, of).map((h) => h.entry.id)).toEqual([mask.id])
    expect(arcanaCarried(inventory, of)).toHaveLength(1)
    expect(arcanaHeld(inventory, of)).toHaveLength(0)
  })
})
