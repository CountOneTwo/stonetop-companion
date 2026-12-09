// The four run decisions the user changed (REVIEW_PHASE11.md 6, 2026-12-09): the campaign name follows
// the GM, deleted stays deleted, the character import's own window, and "which one is yours?".
import { afterEach, describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter } from '../../src/core/characters'
import { makeStamp } from '../../src/core/merge'
import { makeSyncFile, type SyncEntry } from '../../src/core/syncFile'
import type { Campaign, Character } from '../../src/core/model'
import { database } from '../../src/ui/database'
import { refreshStamps } from '../../src/storage/syncStore'
import { applySyncImport, readSyncImport } from '../../src/ui/syncFiles'
import { dismissMergeNotice } from '../../src/ui/merging.svelte'
import { syncKey } from '../../src/core/syncState'

const created: { campaigns: string[]; characters: string[]; notes: string[] } = { campaigns: [], characters: [], notes: [] }
afterEach(async () => {
  // Only what the test made, by id, with its stamps.
  await database.characters.bulkDelete(created.characters)
  await database.campaigns.bulkDelete(created.campaigns)
  await database.notes.bulkDelete(created.notes)
  await database.sync.bulkDelete([
    ...created.characters.map((id) => syncKey('character', id)),
    ...created.campaigns.map((id) => syncKey('campaign', id)),
    ...created.notes.map((id) => syncKey('note', id)),
  ])
  created.campaigns = []
  created.characters = []
  created.notes = []
  dismissMergeNotice()
})

/** A "Send to players" file from the GM. */
function gmFile(campaign: { id: string; name: string }, records: SyncEntry[], writtenAt = new Date(Date.now() + 60_000).toISOString()): string {
  return makeSyncFile({ appVersion: 'test', contentVersion: 'test', writer: { device: 'd-gm', role: 'gm' }, writtenAt, campaign, for: 'players', records })
}
const characterEntry = (character: Character): SyncEntry => ({ type: 'character', record: character, stamps: {}, base: makeStamp(0, ''), seen: {} })

async function playerCampaign(name: string): Promise<Campaign> {
  const mine = createCampaign(name, 'play')
  await database.campaigns.put(mine)
  created.campaigns.push(mine.id)
  await refreshStamps(database, 'campaign', mine.id)
  return mine
}

describe('the campaign name follows the GM (#1)', () => {
  it("overwrites a player's later rename, also when the file holds only a character", async () => {
    const mine = await playerCampaign('Thursday group')
    const brannoc = createCharacter(mine.id, 'Brannoc', 'playbook/the-heavy')
    await database.characters.put(brannoc)
    created.characters.push(brannoc.id)
    // The player renames the campaign now; the GM's file was written a minute later but its name part is older.
    await database.campaigns.put({ ...mine, name: 'My name for it', updatedAt: new Date().toISOString() })
    await refreshStamps(database, 'campaign', mine.id)

    const gm = { id: 'campaign-gm-1', name: 'Winter in Stonetop' }
    const read = await readSyncImport(gmFile(gm, [characterEntry({ ...brannoc, campaignId: gm.id })]))
    if ('error' in read) throw new Error(read.error)
    expect(read.target?.id).toBe(mine.id)
    const { summary } = await applySyncImport(read)
    expect((await database.campaigns.get(mine.id))?.name).toBe('Winter in Stonetop')
    expect(summary.taken).toBeGreaterThan(0)

    // Renamed again by the player: the next file from the GM sets it back.
    await database.campaigns.put({ ...(await database.campaigns.get(mine.id))!, name: 'Again mine', updatedAt: new Date().toISOString() })
    await refreshStamps(database, 'campaign', mine.id)
    const again = await readSyncImport(gmFile(gm, [characterEntry({ ...brannoc, campaignId: gm.id })]))
    if ('error' in again) throw new Error(again.error)
    await applySyncImport(again)
    expect((await database.campaigns.get(mine.id))?.name).toBe('Winter in Stonetop')
  })

  it("leaves a GM's own campaign name alone when a player's file comes in", async () => {
    const run = createCampaign('My table', 'run')
    await database.campaigns.put(run)
    created.campaigns.push(run.id)
    const text = makeSyncFile({ appVersion: 'test', contentVersion: 'test', writer: { device: 'd-p', role: 'player' }, writtenAt: new Date().toISOString(), campaign: { id: run.id, name: 'Player calls it this' }, for: 'gm', records: [] })
    const read = await readSyncImport(text)
    if ('error' in read) throw new Error(read.error)
    await applySyncImport(read)
    expect((await database.campaigns.get(run.id))?.name).toBe('My table')
  })
})
