// Phase 13.2: a round with the players' file, against a fake Drive.
import { afterEach, describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter } from '../../src/core/characters'
import { makeStamp } from '../../src/core/merge'
import { syncKey } from '../../src/core/syncState'
import { makePlayersFile, readPlayersFile } from '../../src/core/playersFile'
import type { Character } from '../../src/core/model'
import { refreshStamps } from '../../src/storage/syncStore'
import { saveCharacter } from '../../src/storage/characterStore'
import { database } from '../../src/ui/database'
import { dismissMergeNotice } from '../../src/ui/merging.svelte'
import { gmPlayersFile } from '../../src/ui/playersSync'
import { playersRound } from '../../src/ui/playersRound'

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

function fakeDrive(text: string) {
  const drive = { text, version: 1, reads: 0, writes: 0 }
  return {
    drive,
    api: {
      fileInfo: async () => ({ id: 'f', version: String(drive.version) }),
      readFile: async () => (drive.reads++, drive.text),
      writeFile: async (_t: string, _id: string, next: string) => {
        drive.writes++
        drive.text = next
        drive.version++
        return { id: 'f', version: String(drive.version) }
      },
    },
  }
}

async function setUp() {
  const campaign = createCampaign('Round group', 'run')
  await database.campaigns.put(campaign)
  created.campaigns.push(campaign.id)
  const ash = createCharacter(campaign.id, 'Ash', 'playbook/the-heavy')
  await saveCharacter(database, ash)
  created.characters.push(ash.id)
  await refreshStamps(database, 'character', ash.id)
  const { drive, api } = fakeDrive((await gmPlayersFile(campaign.id))!.text)
  return { campaign, ash, drive, api }
}

describe("a round with the players' file", () => {
  it('reads and writes nothing more once both sides agree', async () => {
    const { campaign, drive, api } = await setUp()
    const first = await playersRound('t', 'gm', campaign.id, 'f', {}, api)
    expect(drive.writes).toBe(0)
    const reads = drive.reads
    await playersRound('t', 'gm', campaign.id, 'f', first, api)
    expect(drive.reads).toBe(reads)
    expect(drive.writes).toBe(0)
  })

  it("writes the GM's change, and takes a player's", async () => {
    const { campaign, ash, drive, api } = await setUp()
    let state = await playersRound('t', 'gm', campaign.id, 'f', {}, api)
    await saveCharacter(database, { ...(await database.characters.get(ash.id))!, name: 'Ash by GM' })
    state = await playersRound('t', 'gm', campaign.id, 'f', state, api)
    expect(drive.writes).toBe(1)
    expect(drive.text).toContain('Ash by GM')
    // A player renames Ash (their device writes the file).
    const file = readPlayersFile(drive.text)
    const records = file.records.map((e) => (e.type === 'character' ? { ...e, record: { ...(e.record as Character), name: 'Ash by player' }, stamps: { ...e.stamps, '/name': makeStamp(Date.now() + 60_000, 'd-player') } } : e))
    drive.text = makePlayersFile({ ...file, records, writer: { device: 'd-player', role: 'player' } })
    drive.version++
    await playersRound('t', 'gm', campaign.id, 'f', state, api)
    expect((await database.characters.get(ash.id))?.name).toBe('Ash by player')
    expect(drive.writes).toBe(1)
  })
})

describe("a player's round", () => {
  it('after joining: writes its joined mark once, then only when the player changes something', async () => {
    const { campaign, ash, drive, api } = await setUp()
    // This device becomes the player's: the GM's campaign goes, the player joins from the file.
    await database.characters.delete(ash.id)
    await database.campaigns.delete(campaign.id)
    await database.sync.bulkDelete([syncKey('campaign', campaign.id), syncKey('character', ash.id)])
    const { applyPlayersFileAtPlayer } = await import('../../src/ui/playersSync')
    await applyPlayersFileAtPlayer(drive.text, undefined, { mine: ash.id })
    let state = await playersRound('t', 'player', campaign.id, 'f', {}, api)
    expect(drive.writes).toBe(1)
    expect(readPlayersFile(drive.text).joined.map((m) => m.character)).toEqual([ash.id])
    state = await playersRound('t', 'player', campaign.id, 'f', state, api)
    expect(drive.writes).toBe(1)
    await saveCharacter(database, { ...(await database.characters.get(ash.id))!, name: 'Ash, played' })
    await playersRound('t', 'player', campaign.id, 'f', state, api)
    expect(drive.writes).toBe(2)
    expect(readPlayersFile(drive.text).campaign.name).toBe('Round group')
    expect(drive.text).toContain('Ash, played')
    expect(readPlayersFile(drive.text).gmDevices).toEqual([database.clock.device])
  })
})

describe('the GM sees who joined', () => {
  it("reads the joined mark and the player's last change; Stop sharing drops the mark", async () => {
    const { campaign, ash, drive, api } = await setUp()
    await database.campaigns.update(campaign.id, { invites: { [ash.id]: { email: 'p@example.com', permissionId: 'p1', at: '2026-12-10T10:00:00.000Z' } } })
    let state = await playersRound('t', 'gm', campaign.id, 'f', {}, api)
    expect(state.seats?.[ash.id]).toBeUndefined()
    // The player joins and changes Ash (their device writes the file).
    const file = readPlayersFile(drive.text)
    const changed = new Date(Date.now() + 60_000).toISOString()
    const records = file.records.map((e) => (e.type === 'character' ? { ...e, record: { ...(e.record as Character), name: 'Ash (player)' }, stamps: { ...e.stamps, '/name': `${changed}@d-player` } } : e))
    drive.text = makePlayersFile({ ...file, records, joined: [{ character: ash.id, device: 'd-player', at: '2026-12-10T11:00:00.000Z' }] })
    drive.version++
    state = await playersRound('t', 'gm', campaign.id, 'f', state, api)
    expect(state.seats?.[ash.id]).toEqual({ joinedAt: '2026-12-10T11:00:00.000Z', changedAt: changed })
    // Stop sharing: the invite goes, and the GM's next round writes the file without the mark.
    await database.campaigns.update(campaign.id, { invites: {} })
    state = await playersRound('t', 'gm', campaign.id, 'f', state, api)
    expect(readPlayersFile(drive.text).joined).toEqual([])
    expect(state.seats?.[ash.id]?.joinedAt).toBeUndefined()
  })
})
