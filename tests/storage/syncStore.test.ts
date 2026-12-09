// Checks the stamps kept next to each record (src/storage/syncStore.ts, Phase 11.1): the first stamps
// come from the change log, every later save stamps what changed, and deleting a record forgets them.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter, setBlockValue, setLastTab } from '../../src/core/characters'
import { makeStamp, valuePath } from '../../src/core/merge'
import { HybridClock } from '../../src/core/merge'
import { saveCampaign, deleteCampaign } from '../../src/storage/campaignStore'
import { applyCharacterChange, deleteCharacter, saveCharacter } from '../../src/storage/characterStore'
import { type AppDatabase, openDatabase } from '../../src/storage/database'
import { loadSyncState, markSent, refreshStamps } from '../../src/storage/syncStore'
import { isDeletedState, syncKey } from '../../src/core/syncState'

let database: AppDatabase
let now = Date.UTC(2026, 11, 12, 20, 0)
let testNumber = 0

beforeEach(async () => {
  testNumber += 1
  database = openDatabase(`sync-test-${testNumber}-${Date.now()}`)
  database.clock = new HybridClock({ device: 'dev', last: 0 }, () => now)
  await database.open()
})

afterEach(async () => {
  await database.delete()
})

describe('stamps next to the records', () => {
  it('start from the change log, then stamp each save; the open tab is never stamped', async () => {
    const campaign = createCampaign('Winter', 'play')
    await saveCampaign(database, campaign)
    const character = createCharacter(campaign.id, 'Brannoc', 'playbook/the-heavy')
    await saveCharacter(database, character)
    const hp = setBlockValue(character, 'playbook/the-heavy#hp', 12)
    await applyCharacterChange(database, hp)
    const first = await refreshStamps(database, 'character', character.id)
    expect(first?.stamps).toEqual({ [valuePath('playbook/the-heavy#hp')]: makeStamp(hp.change.at, 'dev') })

    now += 60_000
    await applyCharacterChange(database, setLastTab(hp.character, 'gear'))
    const afterTab = await refreshStamps(database, 'character', character.id)
    expect(afterTab?.stamps).toEqual(first?.stamps)

    const xp = setBlockValue(hp.character, 'playbook/the-heavy#xp', 2)
    await applyCharacterChange(database, xp)
    const second = await refreshStamps(database, 'character', character.id)
    expect(second?.stamps[valuePath('playbook/the-heavy#xp')]).toBe(makeStamp(now, 'dev'))
    expect(second?.seen.dev).toBe(makeStamp(now, 'dev'))
  })

  it('a campaign change (steading) is stamped where it changed', async () => {
    const campaign = createCampaign('Winter', 'run')
    await saveCampaign(database, campaign)
    await refreshStamps(database, 'campaign', campaign.id)
    now += 1000
    await database.campaigns.update(campaign.id, { steading: { surplus: 3 } as never })
    const stamped = await refreshStamps(database, 'campaign', campaign.id)
    expect(stamped?.stamps).toEqual({ '/steading': makeStamp(now, 'dev') })
  })

  it('remembers what was sent, and keeps a tombstone in place of a deleted record (decided 2026-12-09)', async () => {
    const campaign = createCampaign('Winter', 'play')
    await saveCampaign(database, campaign)
    const character = createCharacter(campaign.id, 'Brannoc', 'playbook/the-heavy')
    await saveCharacter(database, character)
    await refreshStamps(database, 'character', character.id)
    await refreshStamps(database, 'campaign', campaign.id)
    await markSent(database, 'character', character.id, 'gm', makeStamp(now, 'dev'))
    expect((await loadSyncState(database, 'character', character.id))?.sent).toEqual({ gm: makeStamp(now, 'dev') })
    await deleteCharacter(database, character.id)
    const tombstone = await loadSyncState(database, 'character', character.id)
    expect(isDeletedState(tombstone)).toBe(true)
    expect(tombstone?.snapshot).toBeUndefined()
    expect(Object.keys(tombstone?.stamps ?? {})).toEqual([''])
    expect(tombstone?.sent).toBeUndefined()
    await deleteCampaign(database, campaign.id)
    expect(isDeletedState(await loadSyncState(database, 'campaign', campaign.id))).toBe(true)
    // Only this test's tombstones, by key.
    await database.sync.bulkDelete([syncKey('character', character.id), syncKey('campaign', campaign.id)])
    expect(await database.sync.count()).toBe(0)
  })
})
