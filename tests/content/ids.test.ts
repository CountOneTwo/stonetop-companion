// Content id stability (code review 2026-12-09, finding 3). Characters store what is ticked by the
// book's ids, so an id that disappears loses saved ticks. tests/content/ids.snapshot.txt lists every
// entry id and every id a value is stored under (boxes, choices and their options, tracks, fill-ins,
// stats, hold, repeats). An id may only go away with an entry in src/content/renamedIds.json, which
// carries saved characters over (core/idMigration.ts).
// New ids are fine; to add them to the list, run: UPDATE_IDS=1 npx vitest run tests/content
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contentRenames, migrateCharacter } from '../../src/core/idMigration'
import type { Block, Entry } from '../../src/core/model'
import { createCharacter } from '../../src/core/characters'

const snapshotPath = join(__dirname, 'ids.snapshot.txt')
// The book content files, read as the app reads them (src/content/library.ts).
const contentFolder = join(__dirname, '../../src/content')
const bookEntries = new Map<string, Entry>(
  ['book1', 'book2'].flatMap((book) =>
    readdirSync(join(contentFolder, book))
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => (JSON.parse(readFileSync(join(contentFolder, book, f), 'utf8')) as { entries: Entry[] }).entries.map((e) => [e.id, e] as const)),
  ),
)
const valueTypes = new Set(['checkbox', 'choice', 'track', 'fill-in', 'stats', 'hold', 'repeat', 'starting-moves'])

/** Every id saved data can point at: "entry", "entry#block", "entry#block=option". */
function currentIds(): Set<string> {
  const ids = new Set<string>()
  const walk = (entryId: string, blocks: Block[] | undefined) => {
    for (const block of blocks ?? []) {
      if (valueTypes.has(block.type)) ids.add(`${entryId}#${block.id}`)
      if (block.type === 'choice') {
        for (const option of block.options) {
          ids.add(`${entryId}#${block.id}=${option.id}`)
          walk(entryId, option.details)
        }
      }
      if (block.type === 'repeat') walk(entryId, block.blocks)
    }
  }
  for (const entry of bookEntries.values()) {
    ids.add(entry.id)
    walk(entry.id, entry.blocks)
  }
  return ids
}

/** The ids a rename in renamedIds.json accounts for. */
function renamedAway(): Set<string> {
  return new Set([
    ...contentRenames.entries.map((r) => r.from),
    ...contentRenames.references.map((r) => r.from),
    ...contentRenames.options.map((r) => `${r.reference}=${r.from}`),
  ])
}

describe('content ids', () => {
  const now = currentIds()
  if (process.env.UPDATE_IDS) {
    const kept = readFileSync(snapshotPath, 'utf8').split(/\r?\n/).filter(Boolean)
    writeFileSync(snapshotPath, `${[...new Set([...kept.filter((id) => now.has(id) || renamedAway().has(id)), ...now])].sort().join('\n')}\n`)
  }

  it('no id that saved data can point at disappears without a rename (src/content/renamedIds.json)', () => {
    // Line ends as the checkout made them (CRLF on Windows).
    const snapshot = readFileSync(snapshotPath, 'utf8').split(/\r?\n/).filter(Boolean)
    const away = renamedAway()
    const gone = snapshot.filter((id) => !now.has(id) && !away.has(id))
    expect(gone, 'These ids are gone: add a rename to src/content/renamedIds.json (or restore the id)').toEqual([])
  })

  it('every rename points at ids that exist now', () => {
    for (const r of contentRenames.entries) expect(bookEntries.has(r.to), r.to).toBe(true)
    for (const r of contentRenames.references) expect(now.has(r.to), r.to).toBe(true)
    for (const r of contentRenames.options) for (const to of r.to) expect(now.has(`${r.reference}=${to}`), `${r.reference}=${to}`).toBe(true)
  })
})

describe('carrying saved characters over (core/idMigration.ts)', () => {
  it('a split option becomes both picks; its write-in text moves with it; others stay', () => {
    const character = {
      ...createCharacter('c', 'Wren', 'playbook/the-ranger'),
      values: { 'insert/initiates-of-danu#afon/line-2': ['comes-and-goes-in-the-wood'], 'insert/initiates-of-danu#afon/line-2/comes-and-goes-in-the-wood:text': 'x', 'insert/initiates-of-danu#gwendyl/line-3': ['other'] },
    }
    const { character: after, changed } = migrateCharacter(character)
    expect(changed).toBe(true)
    expect(after.values['insert/initiates-of-danu#afon/line-2']).toEqual(['comes-and-goes', 'in-the-wood'])
    expect(after.values['insert/initiates-of-danu#afon/line-2/comes-and-goes:text']).toBe('x')
    expect(after.values['insert/initiates-of-danu#gwendyl/line-3']).toEqual(['other'])
    // Applying it again changes nothing.
    expect(migrateCharacter(after).changed).toBe(false)
  })

  it('renamed entries and references carry ticks, inserts and gear over', () => {
    const renames = { options: [], references: [{ from: 'move/a#marks-1', to: 'move/a#marks' }], entries: [{ from: 'insert/old', to: 'insert/new' }, { from: 'item/old', to: 'item/new' }] }
    const character = {
      ...createCharacter('c', 'Wren', 'playbook/the-ranger'),
      insertIds: ['insert/old'],
      inventory: [{ id: 'i1', entryId: 'item/old', equipped: true, usesMarked: 1 }],
      values: { 'insert/old#hp': 3, 'move/a#marks-1': 2, 'move/a#marks-10': 1 },
    }
    const { character: after } = migrateCharacter(character, renames)
    expect(after.insertIds).toEqual(['insert/new'])
    expect(after.inventory[0].entryId).toBe('item/new')
    expect(after.values).toEqual({ 'insert/new#hp': 3, 'move/a#marks': 2, 'move/a#marks-10': 1 })
  })

  it('a character without renamed ids stays the same object', () => {
    const character = createCharacter('c', 'Wren', 'playbook/the-ranger')
    expect(migrateCharacter(character).character).toBe(character)
  })
})
