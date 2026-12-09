// Imports are written together or not at all (review 2026-12-09, finding 9): a record that can't be
// written leaves nothing of the file behind, instead of half a campaign.
import { describe, expect, it } from 'vitest'
import { applyCampaignImport, type CampaignImport } from '../../src/ui/campaignFiles'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter } from '../../src/core/characters'
import { createNote } from '../../src/core/notes'
import type { Note } from '../../src/core/model'
import { database } from '../../src/ui/database'

function campaignRead(notes: Note[]): CampaignImport {
  const campaign = createCampaign('Import test', 'run')
  const character = createCharacter(campaign.id, 'Brannoc', 'playbook/the-fox')
  return { content: { campaign, characters: [character], notes, library: [] } as CampaignImport['content'], clashes: [], changedEntries: [], deleted: [] }
}

describe('importing a campaign', () => {
  it('writes the campaign, its characters and notes', async () => {
    const read = campaignRead([])
    read.content.notes.push(createNote(read.content.campaign.id, { type: 'gm' }, 'Session 1', '2026-12-09'))
    await applyCampaignImport(read)
    expect(await database.campaigns.get(read.content.campaign.id)).toBeDefined()
    expect(await database.characters.get(read.content.characters[0].id)).toBeDefined()
    expect(await database.notes.get(read.content.notes[0].id)).toBeDefined()
    await database.notes.delete(read.content.notes[0].id)
    await database.characters.delete(read.content.characters[0].id)
    await database.campaigns.delete(read.content.campaign.id)
  })

  it('writes nothing when one record fails', async () => {
    // A note without an id can't be stored: the whole import is undone.
    const broken = { ...createNote('x', { type: 'gm' }, 'Broken', '2026-12-09'), id: undefined } as unknown as Note
    const read = campaignRead([broken])
    await expect(applyCampaignImport(read)).rejects.toThrow()
    expect(await database.campaigns.get(read.content.campaign.id)).toBeUndefined()
    expect(await database.characters.get(read.content.characters[0].id)).toBeUndefined()
  })
})
