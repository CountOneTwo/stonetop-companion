// Checks saving on the device (src/storage/). Uses a stand-in browser database,
// and a fresh database for every test, so tests never see each other's data.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setBlockValue } from '../../src/core/characters'
import { createCampaign } from '../../src/core/campaigns'
import { createNote } from '../../src/core/notes'
import type { Entry } from '../../src/core/model'
import { deleteCampaign, listCampaigns, loadCampaign, saveCampaign } from '../../src/storage/campaignStore'
import {
  applyCharacterChange,
  deleteCharacter,
  listCharacterChanges,
  listCharacters,
  loadCharacter,
  saveCharacter,
} from '../../src/storage/characterStore'
import { type AppDatabase, openDatabase } from '../../src/storage/database'
import { deleteLibraryEntry, listLibraryEntries, saveLibraryEntry } from '../../src/storage/libraryStore'
import { listCharacterNotes, listGmNotes, saveNote } from '../../src/storage/noteStore'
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
