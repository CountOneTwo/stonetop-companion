// Phase 13.1: the players' file — what each side writes, and how each side merges it in.
import { afterEach, describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter } from '../../src/core/characters'
import { makeStamp } from '../../src/core/merge'
import { syncKey } from '../../src/core/syncState'
import { charactersOf, makePlayersFile, playersFingerprint, readPlayersFile, type PlayersFile } from '../../src/core/playersFile'
import type { Campaign, Character } from '../../src/core/model'
import { refreshStamps } from '../../src/storage/syncStore'
import { saveCharacter, deleteCharacter } from '../../src/storage/characterStore'
import { database } from '../../src/ui/database'
import { dismissMergeNotice, mergeNotice } from '../../src/ui/merging.svelte'
import { applyPlayersFileAtGm, applyPlayersFileAtPlayer, gmPlayersFile, playerPlayersFile } from '../../src/ui/playersSync'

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

const later = (minutes: number, device: string) => makeStamp(Date.now() + minutes * 60_000, device)

async function gmCampaign() {
  const campaign: Campaign = {
    ...createCampaign('Players group', 'run'),
    boards: [{ id: 'b1', name: 'Secret plans', cards: [] }] as unknown as Campaign['boards'],
    steading: { fortunes: 1, hiddenImprovements: ['the-secret'] } as unknown as Campaign['steading'],
  }
  await database.campaigns.put(campaign)
  created.campaigns.push(campaign.id)
  const ash = createCharacter(campaign.id, 'Ash', 'playbook/the-heavy')
  const wren = createCharacter(campaign.id, 'Wren', 'playbook/the-fox')
  for (const c of [ash, wren]) {
    await saveCharacter(database, c)
    created.characters.push(c.id)
    await refreshStamps(database, 'character', c.id)
  }
  return { campaign, ash, wren }
}

/** The file as a player's device writes it after changing one value of a character. */
function playerEdit(file: PlayersFile, characterId: string, change: (c: Character) => Character, path: string, stamp: string): string {
  const records = file.records.map((e) =>
    e.type === 'character' && e.record.id === characterId ? { ...e, record: change(e.record as Character), stamps: { ...e.stamps, [path]: stamp } } : e,
  )
  return makePlayersFile({ ...file, records, writer: { device: 'd-player', role: 'player' } })
}

describe("the GM's players' file", () => {
  it('holds the players’ view only: no boards, no hidden improvements, the GM’s device', async () => {
    const { campaign, ash, wren } = await gmCampaign()
    const built = (await gmPlayersFile(campaign.id))!
    const text = built.text
    expect(text).not.toContain('Secret plans')
    expect(text).not.toContain('the-secret')
    const read = readPlayersFile(text)
    expect([...charactersOf(read).keys()].sort()).toEqual([ash.id, wren.id].sort())
    expect(read.gmDevices).toEqual([database.clock.device])
  })

  it("takes a player's change to a character and the steading, never the name or GM-only parts", async () => {
    const { campaign, ash } = await gmCampaign()
    const built = (await gmPlayersFile(campaign.id))!
    let text = playerEdit(built.file, ash.id, (c) => ({ ...c, name: 'Ash the Bold' }), '/name', later(5, 'd-player'))
    const file = JSON.parse(text)
    const campaignEntry = file.records.find((e: { type: string }) => e.type === 'campaign')
    campaignEntry.record.name = 'Renamed by a player'
    campaignEntry.stamps['/name'] = later(5, 'd-player')
    campaignEntry.record.steading = { ...campaignEntry.record.steading, fortunes: 3 }
    campaignEntry.stamps['/steading/fortunes'] = later(5, 'd-player')
    text = JSON.stringify(file)
    await applyPlayersFileAtGm(text, campaign.id)
    const after = (await database.campaigns.get(campaign.id))!
    expect((await database.characters.get(ash.id))?.name).toBe('Ash the Bold')
    expect(after.name).toBe('Players group')
    expect((after.steading as unknown as { fortunes: number }).fortunes).toBe(3)
    expect((after.steading as unknown as { hiddenImprovements: string[] }).hiddenImprovements).toEqual(['the-secret'])
    expect(after.boards).toHaveLength(1)
  })

  it('a character made on a player’s device arrives at the GM editable', async () => {
    const { campaign } = await gmCampaign()
    const built = (await gmPlayersFile(campaign.id))!
    const newOne = createCharacter(campaign.id, 'Moss', 'playbook/the-ranger')
    created.characters.push(newOne.id)
    const text = makePlayersFile({ ...built.file, records: [...built.file.records, { type: 'character', record: newOne, stamps: {}, base: later(1, 'd-player'), seen: {} }] })
    await applyPlayersFileAtGm(text, campaign.id)
    const moss = await database.characters.get(newOne.id)
    expect(moss?.name).toBe('Moss')
    expect(moss?.viewOnly).toBeUndefined()
  })
})

describe("a player's side", () => {
  /** A GM's file for a campaign that isn't on this device (as a player's device sees it). */
  async function gmFileForPlayer() {
    const { campaign, ash, wren } = await gmCampaign()
    const built = (await gmPlayersFile(campaign.id))!
    // Take the GM's campaign away, as if this were the player's device; keep the file.
    await database.characters.bulkDelete([ash.id, wren.id])
    await database.campaigns.delete(campaign.id)
    await database.sync.bulkDelete([syncKey('campaign', campaign.id), syncKey('character', ash.id), syncKey('character', wren.id)])
    return { campaign, ash, wren, built }
  }

  it('joining makes a play campaign: mine editable, the others view only', async () => {
    const { campaign, ash, wren, built } = await gmFileForPlayer()
    const { campaign: joined } = await applyPlayersFileAtPlayer(built.text, undefined, { mine: ash.id })
    expect(joined.role).toBe('play')
    expect(joined.id).toBe(campaign.id)
    expect((await database.characters.get(ash.id))?.viewOnly).toBeUndefined()
    expect((await database.characters.get(wren.id))?.viewOnly).toBe(true)
    expect(joined.boards).toBeUndefined()
  })

  it("shows the GM's change to my character, whoever wrote the file last", async () => {
    const { ash, built } = await gmFileForPlayer()
    await applyPlayersFileAtPlayer(built.text, undefined, { mine: ash.id })
    dismissMergeNotice()
    // The GM renamed Ash; then another player's device wrote the file.
    const gmDevice = built.file.gmDevices[0]
    const text = playerEdit(built.file, ash.id, (c) => ({ ...c, name: 'Ash (GM)' }), '/name', later(5, gmDevice))
    await applyPlayersFileAtPlayer(text, built.file.campaign.id)
    expect((await database.characters.get(ash.id))?.name).toBe('Ash (GM)')
    expect(mergeNotice.gm.length).toBeGreaterThan(0)
  })

  it('writes back the same content when nothing changed (no endless rewriting)', async () => {
    const { ash, built } = await gmFileForPlayer()
    await applyPlayersFileAtPlayer(built.text, undefined, { mine: ash.id })
    const mine = (await playerPlayersFile(built.file.campaign.id, built.file))!
    // The first time it adds its joined mark (and nothing else); from then on the same.
    expect(mine.file.joined.map((m) => m.character)).toEqual([ash.id])
    expect(playersFingerprint({ ...mine.file, joined: [] })).toBe(playersFingerprint(built.file))
    const again = (await playerPlayersFile(built.file.campaign.id, mine.file))!
    expect(playersFingerprint(again.file)).toBe(playersFingerprint(mine.file))
  })

  it("puts the player's own change into the file, and keeps characters it doesn't have", async () => {
    const { ash, wren, built } = await gmFileForPlayer()
    await applyPlayersFileAtPlayer(built.text, undefined, { mine: ash.id })
    const here = (await database.characters.get(ash.id))!
    await saveCharacter(database, { ...here, name: 'Ash, mine' })
    await database.characters.delete(wren.id)
    const mine = (await playerPlayersFile(built.file.campaign.id, built.file))!
    const chars = charactersOf(mine.file)
    expect((chars.get(ash.id)?.record as Character).name).toBe('Ash, mine')
    expect(chars.has(wren.id)).toBe(true)
    expect(mine.file.deleted).toEqual([])
  })

  it('a character the GM deleted goes on the player’s device too', async () => {
    const { campaign, ash, wren } = await gmCampaign()
    await deleteCharacter(database, wren.id)
    const built = (await gmPlayersFile(campaign.id, readPlayersFile(makePlayersFile({ appVersion: '', contentVersion: '', writer: { device: 'x', role: 'gm' }, writtenAt: '', campaign: { id: campaign.id, name: campaign.name }, for: 'players', records: [{ type: 'character', record: wren, stamps: {}, base: makeStamp(0, ''), seen: {} }], deleted: [], gmDevices: [], joined: [] }))))!
    expect(built.file.deleted.map((t) => t.id)).toEqual([wren.id])
    expect(charactersOf(built.file).has(ash.id)).toBe(true)
  })
})
