// Two devices exchanging files (Phase 11.2–11.3), as far as one test database can show it: a GM's
// "Send to players" file merged on a player's device (the GM's change applies with a notice, a clash
// offers "Use mine", other players' sheets come in view only, the steading merges), a file sent back,
// and an old campaign file that still imports and merges.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter } from '../../src/core/characters'
import { makeStamp, valuePath, type Stamped } from '../../src/core/merge'
import { makeSyncFile } from '../../src/core/syncFile'
import { newSteading } from '../../src/core/steading'
import type { Campaign, Character } from '../../src/core/model'
import { database } from '../../src/ui/database'
import { refreshStamps } from '../../src/storage/syncStore'
import { applySyncImport, planSend, readSyncImport, sendFileText } from '../../src/ui/syncFiles'
import { dismissMergeNotice, mergeNotice, useMine } from '../../src/ui/merging.svelte'
import { applyCampaignImport, readCampaignImport } from '../../src/ui/campaignFiles'
import { makeCampaignFile } from '../../src/core/exports'
import { syncKey } from '../../src/core/syncState'

const created: { campaigns: string[]; characters: string[] } = { campaigns: [], characters: [] }
afterEach(async () => {
  // Only what the test made, by id, with its stamps.
  await database.characters.bulkDelete(created.characters)
  await database.campaigns.bulkDelete(created.campaigns)
  await database.sync.bulkDelete([...created.characters.map((id) => syncKey('character', id)), ...created.campaigns.map((id) => syncKey('campaign', id))])
  created.campaigns = []
  created.characters = []
  dismissMergeNotice()
  vi.unstubAllGlobals()
})

const hp = 'playbook/the-heavy#hp'
const gmStamp = makeStamp(Date.now() + 60_000, 'd-gm')
const later = (_minutes: number) => gmStamp

describe("the GM's file on a player's device", () => {
  it('applies the GM change with a notice, offers "Use mine" on a clash, adds others view only, merges the steading', async () => {
    // The player's device: their own campaign and character (made from the GM's file earlier: same id).
    const mine = createCampaign('Thursday group', 'play')
    const brannoc = createCharacter(mine.id, 'Brannoc', 'playbook/the-heavy')
    await database.campaigns.put({ ...mine, steading: newSteading() })
    await database.characters.put(brannoc)
    created.campaigns.push(mine.id)
    created.characters.push(brannoc.id)
    await refreshStamps(database, 'character', brannoc.id)
    await refreshStamps(database, 'campaign', mine.id)
    // The player sets HP 11 (stamped now) …
    await database.characters.put({ ...brannoc, values: { [hp]: 11 } })
    await refreshStamps(database, 'character', brannoc.id)

    // … and the GM, a minute later and without having seen it, sets HP 9 and Wren joins.
    const gmCampaign = createCampaign('Winter in Stonetop', 'run')
    const wren = createCharacter(gmCampaign.id, 'Wren', 'playbook/the-fox')
    created.characters.push(wren.id)
    created.campaigns.push(gmCampaign.id)
    const steading = { ...newSteading(), surplus: 3 }
    const text = makeSyncFile({
      appVersion: 'test',
      contentVersion: 'test',
      writer: { device: 'd-gm', role: 'gm' },
      writtenAt: new Date().toISOString(),
      campaign: { id: gmCampaign.id, name: gmCampaign.name },
      for: 'players',
      records: [
        { type: 'campaign', record: { id: gmCampaign.id, name: gmCampaign.name, steading } as unknown as Campaign, stamps: { '/steading/surplus': later(1) }, base: makeStamp(0, ''), seen: {} },
        { type: 'character', record: { ...brannoc, campaignId: gmCampaign.id, values: { [hp]: 9 } }, stamps: { [valuePath(hp)]: later(1) }, base: makeStamp(0, ''), seen: {} },
        { type: 'character', record: wren, stamps: {}, base: makeStamp(0, ''), seen: {} },
      ],
    })

    const read = await readSyncImport(text)
    if ('error' in read) throw new Error(read.error)
    expect(read.target?.id).toBe(mine.id) // found by the player's own character
    expect(read.merging).toEqual(['Brannoc'])
    expect(read.adding).toEqual(['Wren'])
    const { summary } = await applySyncImport(read)

    const after = await database.characters.get(brannoc.id)
    expect(after?.values[hp]).toBe(9)
    expect(after?.campaignId).toBe(mine.id)
    expect(summary.gm[0]).toMatch(/^(GM|SL): HP 11 → 9$/)
    expect(mergeNotice.clashes).toHaveLength(1)
    expect(mergeNotice.clashes[0]).toMatchObject({ mine: 11, kept: 9, label: 'HP' })
    const otherSheet = await database.characters.get(wren.id)
    expect(otherSheet?.viewOnly).toBe(true)
    expect(otherSheet?.campaignId).toBe(mine.id)
    const campaign = await database.campaigns.get(mine.id)
    expect(campaign?.steading?.surplus).toBe(3)
    expect(campaign?.name).toBe('Winter in Stonetop') // the name always follows the GM's (decided 2026-12-09)

    // "Use mine" brings 11 back, as a change made now (so it wins the next merge too).
    await useMine()
    const restored = await database.characters.get(brannoc.id)
    expect(restored?.values[hp]).toBe(11)
    const stamped = await refreshStamps(database, 'character', brannoc.id)
    expect(stamped!.stamps[valuePath(hp)] > later(1)).toBe(true)
    expect(mergeNotice.clashes).toHaveLength(0)

    // Sending back to the GM: own character and the steading; never Wren's sheet.
    const plan = await planSend(mine.id)
    expect(plan?.to).toBe('gm')
    expect(plan?.items.map((i) => i.label).slice(1)).toEqual(['Brannoc'])
    expect(plan?.items[0].key).toBe(syncKey('campaign', mine.id))
    const { text: back } = sendFileText(plan!, false)
    const data = JSON.parse(back)
    expect(data.records.find((r: { type: string }) => r.type === 'campaign').record).toEqual({ id: mine.id, steading: campaign!.steading })
    expect(back).not.toContain(wren.id)
  })

  it("the GM's version for players holds nothing GM-only", async () => {
    const run = createCampaign('Winter', 'run')
    const fox = createCharacter(run.id, 'Wren', 'playbook/the-fox')
    created.campaigns.push(run.id)
    created.characters.push(fox.id)
    await database.campaigns.put({ ...run, boards: [{ id: 'board-secret-plans', name: 'Secret plans', group: '', cards: [], lines: [] }], opponents: [], steading: { ...newSteading(), hiddenImprovements: ['the-secret-one'] } })
    await database.characters.put(fox)
    const plan = await planSend(run.id)
    expect(plan?.to).toBe('players')
    const { text } = sendFileText(plan!, false)
    expect(text).not.toContain('Secret plans')
    expect(text).not.toContain('board-secret-plans')
    expect(text).not.toContain('the-secret-one')
    expect(text).not.toContain('"role": "run"')
    expect(JSON.parse(text).records.map((r: { type: string }) => r.type)).toEqual(['campaign', 'character'])
  })
})

describe('an old campaign file (before Phase 11)', () => {
  it('still imports, and merges into the campaign here instead of replacing it', async () => {
    const run = createCampaign('Winter', 'run')
    const brannoc: Character = { ...createCharacter(run.id, 'Brannoc', 'playbook/the-heavy'), updatedAt: '2026-01-01T00:00:00.000Z' }
    created.campaigns.push(run.id)
    created.characters.push(brannoc.id)
    await database.campaigns.put({ ...run, boards: [{ id: 'b1', name: 'Only here', group: '', cards: [], lines: [] }] })
    await database.characters.put({ ...brannoc, values: { [hp]: 5 } })
    // The file: the campaign without the board, the character saved later with XP.
    const fileCharacter = { ...brannoc, values: { [hp]: 5, 'playbook/the-heavy#xp': 3 }, updatedAt: '2099-01-01T00:00:00.000Z' }
    const read = await readCampaignImport(makeCampaignFile({ ...run }, [fileCharacter], [], []))
    if ('error' in read) throw new Error(read.error)
    const { summary } = await applyCampaignImport(read)
    expect((await database.campaigns.get(run.id))?.boards?.[0].name).toBe('Only here')
    expect((await database.characters.get(brannoc.id))?.values).toEqual({ [hp]: 5, 'playbook/the-heavy#xp': 3 })
    expect(summary.taken).toBeGreaterThanOrEqual(1)
  })
})

// Keeps the type import used (the stamped shape the files carry).
export type _Shape = Stamped<Character>
