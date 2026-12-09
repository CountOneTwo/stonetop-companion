// Phase 12.1: the Drive campaign file and deletions travelling through it (docs/PHASE12_DRIVE_SYNC.md).
import { afterEach, describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter } from '../../src/core/characters'
import { makeStamp } from '../../src/core/merge'
import { isDeletedState, syncKey } from '../../src/core/syncState'
import { makeDriveCampaign, readDriveCampaign, recordKeysOf, tombstonesToWrite, type DriveTombstone } from '../../src/core/driveCampaign'
import { applyTombstone, loadSyncState, refreshStamps } from '../../src/storage/syncStore'
import { deleteCharacter, saveCharacter } from '../../src/storage/characterStore'
import { database } from '../../src/ui/database'
import { mergeInto, newSummary, dismissMergeNotice } from '../../src/ui/merging.svelte'
import { campaignFileText } from '../../src/ui/campaignFiles'
import type { Character } from '../../src/core/model'

const created: { campaigns: string[]; characters: string[] } = { campaigns: [], characters: [] }
afterEach(async () => {
  await database.characters.bulkDelete(created.characters)
  await database.campaigns.bulkDelete(created.campaigns)
  await database.changes.where('recordId').anyOf(created.characters).delete()
  await database.sync.bulkDelete([...created.characters.map((id) => syncKey('character', id)), ...created.campaigns.map((id) => syncKey('campaign', id))])
  created.campaigns = []
  created.characters = []
  dismissMergeNotice()
})

const later = (minutes: number, device = 'd-other') => makeStamp(Date.now() + minutes * 60_000, device)

async function campaignWithCharacter() {
  const campaign = createCampaign('Drive group', 'run')
  await database.campaigns.put(campaign)
  created.campaigns.push(campaign.id)
  const character: Character = createCharacter(campaign.id, 'Ash', 'playbook/the-heavy')
  await saveCharacter(database, character)
  created.characters.push(character.id)
  await refreshStamps(database, 'character', character.id)
  return { campaign, character }
}

describe('the Drive campaign file', () => {
  it('is a campaign file with the deletions added, and reads back', async () => {
    const { campaign, character } = await campaignWithCharacter()
    const made = await campaignFileText(campaign.id)
    expect(made?.keys.has(syncKey('character', character.id))).toBe(true)
    const deleted: DriveTombstone[] = [{ type: 'note', id: 'n-1', stamp: later(0) }]
    const read = readDriveCampaign(makeDriveCampaign(made!.text, deleted))
    expect(read.campaign.id).toBe(campaign.id)
    expect(read.characters.map((c) => c.id)).toEqual([character.id])
    expect(read.deleted).toEqual(deleted)
    expect(recordKeysOf(read)).toContain(syncKey('character', character.id))
  })

  it('keeps the tombstones that concern the file, the newer one per record, none for a record it holds', () => {
    const later = (minutes: number) => makeStamp(Date.UTC(2026, 11, 9, 22, minutes), 'd-other')
    const fileDeleted: DriveTombstone[] = [{ type: 'note', id: 'a', stamp: later(1) }]
    const local: DriveTombstone[] = [
      { type: 'note', id: 'a', stamp: later(2) },
      { type: 'character', id: 'b', stamp: later(1) },
      { type: 'character', id: 'never-in-file', stamp: later(1) },
      { type: 'character', id: 'back', stamp: later(1) },
    ]
    const out = tombstonesToWrite(['character:b', 'character:back'], fileDeleted, local, new Set(['character:back']))
    expect(out).toEqual([
      { type: 'note', id: 'a', stamp: later(2) },
      { type: 'character', id: 'b', stamp: later(1) },
    ])
  })
})

describe('a deletion from the Drive file', () => {
  it('deletes the record here when nothing here is newer, and keeps the tombstone', async () => {
    const { character } = await campaignWithCharacter()
    await database.transaction('rw', [database.characters, database.campaigns, database.notes, database.changes, database.sync], () => applyTombstone(database, 'character', character.id, later(5)))
    expect(await database.characters.get(character.id)).toBeUndefined()
    expect(isDeletedState(await loadSyncState(database, 'character', character.id))).toBe(true)
  })

  it('keeps the record when it changed here after the deletion', async () => {
    const { character } = await campaignWithCharacter()
    const deletedAt = makeStamp(Date.now() - 60_000, 'd-other')
    await saveCharacter(database, { ...character, name: 'Ash the Bold' })
    await refreshStamps(database, 'character', character.id)
    const result = await database.transaction('rw', [database.characters, database.campaigns, database.notes, database.changes, database.sync], () => applyTombstone(database, 'character', character.id, deletedAt))
    expect(result).toBe('kept')
    expect((await database.characters.get(character.id))?.name).toBe('Ash the Bold')
  })

  it('notes a deletion of a record that is not here', async () => {
    const id = `missing-${Date.now()}`
    created.characters.push(id)
    expect(await applyTombstone(database, 'character', id, later(1))).toBe('noted')
    expect(isDeletedState(await loadSyncState(database, 'character', id))).toBe(true)
  })
})

describe('a record deleted here, merged by stamps (Drive sync)', () => {
  it('comes back when the file changed it after the deletion, and stays deleted otherwise', async () => {
    const { character } = await campaignWithCharacter()
    const before = await refreshStamps(database, 'character', character.id)
    await deleteCharacter(database, character.id)

    const old = { ...before!, record: { ...character, name: 'Old copy' } }
    await database.transaction('rw', [database.characters, database.campaigns, database.notes, database.library, database.sync, database.changes], () => mergeInto('character', old, newSummary(), { byStamps: true }))
    expect(await database.characters.get(character.id)).toBeUndefined()

    const changedLater = { ...before!, record: { ...character, name: 'Renamed later' }, stamps: { ...before!.stamps, '/name': later(10) } }
    const summary = newSummary()
    await database.transaction('rw', [database.characters, database.campaigns, database.notes, database.library, database.sync, database.changes], () => mergeInto('character', changedLater, summary, { byStamps: true }))
    expect((await database.characters.get(character.id))?.name).toBe('Renamed later')
    expect(summary.restored).toBe(1)
  })
})
