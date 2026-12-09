// Phase 12.3: one sync round against a fake Drive (one stored text with a version).
import { afterEach, describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter } from '../../src/core/characters'
import { makeStamp } from '../../src/core/merge'
import { syncKey } from '../../src/core/syncState'
import { fingerprintOf, makeDriveCampaign, readDriveCampaign } from '../../src/core/driveCampaign'
import { refreshStamps } from '../../src/storage/syncStore'
import { deleteCharacter, saveCharacter } from '../../src/storage/characterStore'
import { database } from '../../src/ui/database'
import { dismissMergeNotice } from '../../src/ui/merging.svelte'
import { campaignFileText } from '../../src/ui/campaignFiles'
import { syncRound, type DriveLink } from '../../src/ui/driveSync.svelte'
import type { DriveFile } from '../../src/drive/driveApi'

const created: { campaigns: string[]; characters: string[] } = { campaigns: [], characters: [] }
afterEach(async () => {
  await database.characters.bulkDelete(created.characters)
  await database.campaigns.bulkDelete(created.campaigns)
  await database.changes.where('recordId').anyOf([...created.characters, ...created.campaigns]).delete()
  await database.sync.bulkDelete([...created.characters.map((id) => syncKey('character', id)), ...created.campaigns.map((id) => syncKey('campaign', id))])
  created.campaigns = []
  created.characters = []
  dismissMergeNotice()
})

/** A Drive holding one file. */
function fakeDrive(text: string) {
  const state = { text, version: 1, writes: 0 }
  const file = (): DriveFile => ({ id: 'f1', version: String(state.version), appProperties: { campaignName: 'Drive group' } })
  return {
    state,
    api: {
      fileInfo: async () => file(),
      readFile: async () => state.text,
      writeFile: async (_t: string, _id: string, next: string) => {
        state.text = next
        state.version++
        state.writes++
        return file()
      },
      setAppProperties: async () => file(),
    },
  }
}

async function linkedCampaign() {
  const campaign = createCampaign('Drive group', 'run')
  await database.campaigns.put(campaign)
  created.campaigns.push(campaign.id)
  const character = createCharacter(campaign.id, 'Ash', 'playbook/the-heavy')
  await saveCharacter(database, character)
  created.characters.push(character.id)
  const made = (await campaignFileText(campaign.id))!
  const text = makeDriveCampaign(made.text, [])
  const drive = fakeDrive(text)
  const link: DriveLink = { fileId: 'f1', version: '1', fingerprint: fingerprintOf(readDriveCampaign(text)), keys: [...made.keys], deleted: [] }
  return { campaign, character, drive, link }
}

describe('a Drive sync round', () => {
  it('writes nothing when neither side changed', async () => {
    const { campaign, drive, link } = await linkedCampaign()
    const next = await syncRound('tok', campaign.id, link, drive.api)
    expect(drive.state.writes).toBe(0)
    expect(next.syncedAt).toBeTruthy()
  })

  it('writes a change made here', async () => {
    const { campaign, character, drive, link } = await linkedCampaign()
    await saveCharacter(database, { ...character, name: 'Ash the Bold' })
    const next = await syncRound('tok', campaign.id, link, drive.api)
    expect(drive.state.writes).toBe(1)
    expect(readDriveCampaign(drive.state.text).characters[0].name).toBe('Ash the Bold')
    expect(next.version).toBe('2')
  })

  it("takes the other device's change and doesn't write it back", async () => {
    const { campaign, character, drive, link } = await linkedCampaign()
    // The other device renamed the character and wrote the file.
    const file = JSON.parse(drive.state.text)
    const key = syncKey('character', character.id)
    file.characters[0].name = 'Ash of the Hills'
    file.sync.records[key].stamps['/name'] = makeStamp(Date.now() + 60_000, 'd-other')
    file.sync.writer.device = 'd-other'
    drive.state.text = JSON.stringify(file)
    drive.state.version = 2
    await syncRound('tok', campaign.id, link, drive.api)
    expect((await database.characters.get(character.id))?.name).toBe('Ash of the Hills')
    expect(drive.state.writes).toBe(0)
  })

  it('carries a deletion made here into the file, and the file takes it', async () => {
    const { campaign, character, drive, link } = await linkedCampaign()
    await refreshStamps(database, 'character', character.id)
    await deleteCharacter(database, character.id)
    await syncRound('tok', campaign.id, link, drive.api)
    const inDrive = readDriveCampaign(drive.state.text)
    expect(inDrive.characters).toEqual([])
    expect(inDrive.deleted.map((t) => t.id)).toContain(character.id)
  })
})
