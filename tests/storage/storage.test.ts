// Checks saving on the device (src/storage/). Uses a stand-in browser database,
// and a fresh database for every test, so tests never see each other's data.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setBlockValue, setLastTab } from '../../src/core/characters'
import { createCampaign } from '../../src/core/campaigns'
import { createNote } from '../../src/core/notes'
import type { Entry } from '../../src/core/model'
import { deleteCampaign, listCampaigns, loadCampaign, saveCampaign } from '../../src/storage/campaignStore'
import {
  applyCharacterChange,
  deleteCharacter,
  listCharacterChanges,
  listCharacters,
  pruneChangeLog,
  loadCharacter,
  saveCharacter,
} from '../../src/storage/characterStore'
import { type AppDatabase, openDatabase } from '../../src/storage/database'
import { deleteLibraryEntry, listLibraryEntries, saveLibraryEntry } from '../../src/storage/libraryStore'
import { listCharacterNotes, listGmNotes, notesLinkedTo, saveNote } from '../../src/storage/noteStore'
import { exampleCampaignWithCharacter } from '../exampleData'

let database: AppDatabase
let testNumber = 0

beforeEach(async () => {
  testNumber += 1
  database = openDatabase(`test-${testNumber}-${Date.now()}`)
  await database.open()
})

afterEach(async () => {
  await database.delete()
})

describe('characters', () => {
  it('are saved, reloaded and unchanged (build step 0.2 check)', async () => {
    const { campaign, character } = exampleCampaignWithCharacter()
    await saveCampaign(database, campaign)
    await saveCharacter(database, character)

    // A second connection, like reopening the app later.
    const reopened = openDatabase(database.name)
    const reloaded = await loadCharacter(reopened, character.id)
    reopened.close()

    expect(reloaded).toEqual(character)
  })

  it('survive closing and reopening the app with every kind of value intact', async () => {
    const { character } = exampleCampaignWithCharacter()
    await saveCharacter(database, character)
    database.close()
    database = openDatabase(database.name)
    const reloaded = await loadCharacter(database, character.id)
    expect(reloaded?.values['playbook/the-heavy#hp']).toBe(14)
    expect(reloaded?.values['playbook/the-heavy#debility-dazed']).toBe(true)
    expect(reloaded?.values['playbook/the-heavy#special-possessions']).toEqual(['smithy', 'weapons-of-war'])
    expect(reloaded?.insertIds).toEqual(['insert/animal-companion'])
    expect(reloaded?.inventory[0]).toMatchObject({ entryId: 'item/battleaxe', equipped: true, usesMarked: 1 })
  })

  it('are listed per campaign, sorted by name', async () => {
    const { campaign, character } = exampleCampaignWithCharacter()
    const other = { ...character, id: 'other', name: 'Ilse' }
    const elsewhere = { ...character, id: 'elsewhere', campaignId: 'another-campaign' }
    await saveCharacter(database, character)
    await saveCharacter(database, other)
    await saveCharacter(database, elsewhere)
    const names = (await listCharacters(database, campaign.id)).map((c) => c.name)
    expect(names).toEqual(['Brannoc', 'Ilse'])
  })

  it('save every change together with its change log entry', async () => {
    const { character } = exampleCampaignWithCharacter()
    await saveCharacter(database, character)
    const first = setBlockValue(character, 'playbook/the-heavy#hp', 12)
    await applyCharacterChange(database, first)
    const second = setBlockValue(first.character, 'playbook/the-heavy#hp', 10)
    await applyCharacterChange(database, second)

    expect((await loadCharacter(database, character.id))?.values['playbook/the-heavy#hp']).toBe(10)
    const log = await listCharacterChanges(database, character.id)
    expect(log.map((change) => [change.before, change.after])).toEqual([
      [14, 12],
      [12, 10],
    ])
  })

  it('are deleted together with their own notes', async () => {
    const { campaign, character } = exampleCampaignWithCharacter()
    await saveCharacter(database, character)
    await saveNote(database, createNote(campaign.id, { type: 'character', characterId: character.id }, 'S1', '2026-11-21'))
    await saveNote(database, createNote(campaign.id, { type: 'gm' }, 'GM prep', '2026-11-21'))
    await deleteCharacter(database, character.id)
    expect(await loadCharacter(database, character.id)).toBeUndefined()
    expect(await listCharacterNotes(database, character.id)).toEqual([])
    expect(await listGmNotes(database, campaign.id)).toHaveLength(1)
  })
})

describe('campaigns', () => {
  it('are saved and listed by name', async () => {
    await saveCampaign(database, createCampaign('Winter in Stonetop', 'play'))
    await saveCampaign(database, createCampaign('Tuesday group', 'run'))
    const names = (await listCampaigns(database)).map((c) => c.name)
    expect(names).toEqual(['Tuesday group', 'Winter in Stonetop'])
  })

  it('are deleted with all their characters and notes', async () => {
    const { campaign, character } = exampleCampaignWithCharacter()
    await saveCampaign(database, campaign)
    await saveCharacter(database, character)
    await saveNote(database, createNote(campaign.id, { type: 'gm' }, 'Prep', '2026-11-21'))
    await deleteCampaign(database, campaign.id)
    expect(await loadCampaign(database, campaign.id)).toBeUndefined()
    expect(await listCharacters(database, campaign.id)).toEqual([])
    expect(await listGmNotes(database, campaign.id)).toEqual([])
  })
})

describe('notes', () => {
  it('list a character\'s notes newest first, separate from the GM\'s', async () => {
    const owner = { type: 'character' as const, characterId: 'ch1' }
    await saveNote(database, createNote('c1', owner, 'Session 3', '2026-11-21'))
    await saveNote(database, createNote('c1', owner, 'Session 4', '2026-11-28'))
    await saveNote(database, createNote('c1', { type: 'gm' }, 'GM', '2026-11-28'))
    expect((await listCharacterNotes(database, 'ch1')).map((n) => n.title)).toEqual(['Session 4', 'Session 3'])
    expect((await listGmNotes(database, 'c1')).map((n) => n.title)).toEqual(['GM'])
  })
})

describe('library', () => {
  const customArcanum: Entry = {
    id: 'custom/lantern-of-the-ford',
    kind: 'arcanum',
    source: { type: 'custom' },
    name: { en: 'Lantern of the Ford', de: 'Laterne der Furt' },
    tags: ['arcanum'],
    blocks: [{ id: 'secret', type: 'text', style: 'paragraph', text: { en: 'It whispers.' }, hidden: true }],
    links: [],
  }

  it('saves custom entries and lists them by kind', async () => {
    await saveLibraryEntry(database, customArcanum)
    expect(await listLibraryEntries(database, 'arcanum')).toEqual([customArcanum])
    expect(await listLibraryEntries(database, 'item')).toEqual([])
    await deleteLibraryEntry(database, customArcanum.id)
    expect(await listLibraryEntries(database)).toEqual([])
  })

  it('refuses book entries (they ship with the app)', async () => {
    const bookEntry: Entry = { ...customArcanum, id: 'arcanum/x', source: { type: 'book', book: 'II' } }
    await expect(saveLibraryEntry(database, bookEntry)).rejects.toThrow()
  })
})

describe('database version 2 (step 6.7)', () => {
  it('keeps every campaign, character, library entry and change, and gives old notes their kind', async () => {
    const { default: Dexie } = await import('dexie')
    const name = `test-migration-${Date.now()}`
    // The layout of version 1, as an older app left it.
    const old = new Dexie(name)
    old.version(1).stores({ campaigns: 'id, name', characters: 'id, campaignId', notes: 'id, campaignId, owner.characterId', library: 'id, kind', changes: 'id, at, recordId', settings: 'key' })
    const { campaign, character } = exampleCampaignWithCharacter()
    const custom: Entry = { id: 'item/custom-x', kind: 'item', source: { type: 'custom' }, name: { en: 'X' }, tags: [], blocks: [], links: [] }
    const oldNote = { id: 'n-old', campaignId: campaign.id, owner: { type: 'gm' }, title: 'Old', sessionDate: '2026-12-01', text: 'kept', linkedEntryIds: ['move/defy-danger'], createdAt: '', updatedAt: '' }
    await old.table('campaigns').put(campaign)
    await old.table('characters').put(character)
    await old.table('library').put(custom)
    await old.table('changes').put({ id: 'ch1', at: '2026-12-01', recordId: character.id })
    await old.table('notes').put(oldNote)
    await old.table('settings').put({ key: 'k', value: 1 })
    old.close()

    const upgraded = openDatabase(name)
    expect(await upgraded.campaigns.get(campaign.id)).toEqual(campaign)
    expect(await upgraded.characters.get(character.id)).toEqual(character)
    expect(await upgraded.library.get(custom.id)).toEqual(custom)
    expect(await upgraded.changes.count()).toBe(1)
    expect(await upgraded.settings.get('k')).toEqual({ key: 'k', value: 1 })
    expect(await upgraded.notes.get('n-old')).toEqual({ ...oldNote, kind: 'note' })
    expect((await notesLinkedTo(upgraded, 'move/defy-danger')).map((n) => n.id)).toEqual(['n-old'])
    expect(upgraded.verno).toBe(2)
    await upgraded.delete()
  })
})

describe('backup of everything (review 2026-12-09, finding 1)', () => {
  it('a whole device goes out and comes back on an empty one, all or nothing', async () => {
    const { makeBackupFile, readBackupFile, recordsToRestore } = await import('../../src/core/backup')
    const { idsHere, readEverything, writeEverything } = await import('../../src/storage/backupStore')
    const { campaign, character } = exampleCampaignWithCharacter()
    const run = { ...createCampaign('GM table', 'run'), boards: [{ id: 'b1', name: 'Map', group: '', cards: [], lines: [] }] }
    await saveCampaign(database, campaign)
    await saveCampaign(database, run)
    await saveCharacter(database, character)
    await saveNote(database, createNote(run.id, { type: 'gm' }, 'GM', '2026-12-01'))
    await saveNote(database, createNote(campaign.id, { type: 'character', characterId: character.id }, 'Mine', '2026-12-02'))
    const entry: Entry = { id: 'item/custom-1', kind: 'item', source: { type: 'custom' }, name: { en: 'Unused rope' }, tags: [], links: [], blocks: [] }
    await saveLibraryEntry(database, entry)

    const text = makeBackupFile(await readEverything(database))
    const other = openDatabase(`${database.name}-other`)
    try {
      const { exportedAt: _, ...read } = readBackupFile(text)
      await writeEverything(other, recordsToRestore(read, await idsHere(other), 'keep'))
      expect((await listCampaigns(other)).map((c) => c.name).sort()).toEqual(['GM table', 'Winter in Stonetop'])
      expect((await loadCampaign(other, run.id))?.boards?.[0].name).toBe('Map')
      expect((await loadCharacter(other, character.id))?.campaignId).toBe(campaign.id)
      expect(await listGmNotes(other, run.id)).toHaveLength(1)
      expect(await listCharacterNotes(other, character.id)).toHaveLength(1)
      expect((await listLibraryEntries(other)).map((e) => e.id)).toEqual(['item/custom-1'])
      // Restoring again with "keep" changes nothing; everything is already there.
      const again = recordsToRestore(read, await idsHere(other), 'keep')
      expect(again.campaigns.length + again.characters.length + again.notes.length + again.library.length).toBe(0)
    } finally {
      await other.delete()
    }
  })
})

describe('renamed content ids (review 2026-12-09, finding 3)', () => {
  it('a character saved with an id renamed since comes back with the new ids', async () => {
    const { character } = exampleCampaignWithCharacter()
    await saveCharacter(database, { ...character, values: { ...character.values, 'insert/initiates-of-danu#gwendyl/line-2': ['a-big-family-has-taken-you-in'] } })
    const loaded = await loadCharacter(database, character.id)
    expect(loaded?.values['insert/initiates-of-danu#gwendyl/line-2']).toEqual(['a-big-family', 'has-taken-you-in'])
    expect((await listCharacters(database, character.campaignId))[0].values['insert/initiates-of-danu#gwendyl/line-2']).toEqual(['a-big-family', 'has-taken-you-in'])
  })
})

describe('the change log (review 2026-12-09, finding 10)', () => {
  it('leaves out tab switches, and goes with its character or campaign', async () => {
    const { campaign, character } = exampleCampaignWithCharacter()
    await saveCampaign(database, campaign)
    await saveCharacter(database, character)
    await applyCharacterChange(database, setLastTab(character, 'moves'))
    expect(await listCharacterChanges(database, character.id)).toEqual([])
    expect((await loadCharacter(database, character.id))?.lastTab).toBe('moves')
    await applyCharacterChange(database, setBlockValue(character, 'x#y', true))
    expect(await listCharacterChanges(database, character.id)).toHaveLength(1)
    await deleteCampaign(database, campaign.id)
    expect(await database.changes.count()).toBe(0)
  })

  it('keeps only the newest changes of each character, and none of characters gone', async () => {
    const { character } = exampleCampaignWithCharacter()
    await saveCharacter(database, character)
    let current = character
    for (let i = 0; i < 5; i++) {
      const result = setBlockValue(current, `x#n${i}`, i)
      current = result.character
      await applyCharacterChange(database, result)
    }
    await database.changes.add({ id: 'orphan', at: '2026-01-01T00:00:00.000Z', recordType: 'character', recordId: 'gone', action: 'set-value', path: 'x', before: 1, after: 2 })
    expect(await pruneChangeLog(database, 3)).toBe(3)
    expect((await listCharacterChanges(database, character.id)).map((c) => c.path)).toEqual(['x#n2', 'x#n3', 'x#n4'])
  })
})
