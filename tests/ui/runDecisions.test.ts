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
import { isDeletedState, syncKey } from '../../src/core/syncState'
import { loadSyncState } from '../../src/storage/syncStore'
import { deleteCharacter, saveCharacter } from '../../src/storage/characterStore'
import { deleteCampaign, saveCampaign } from '../../src/storage/campaignStore'
import { deleteNote, saveNote } from '../../src/storage/noteStore'
import { makeCharacterFile } from '../../src/core/characterFile'
import { makeCampaignFile } from '../../src/core/exports'
import { createNote } from '../../src/core/notes'
import { makeBackupFile, readBackupFile } from '../../src/core/backup'
import { applyBackupRestore, readBackupRestore } from '../../src/ui/backupFiles'
import { readEverything } from '../../src/storage/backupStore'
import { applyCharacterImport, characterImportAsks, readCharacterImport } from '../../src/ui/characterFiles'
import { applyCampaignImport, campaignImportAsks, readCampaignImport } from '../../src/ui/campaignFiles'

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

describe('which one is yours? (#9)', () => {
  it('keeps the picked one editable and brings the other new ones in view only', async () => {
    // A new phone: nothing of the campaign here yet.
    const gm = createCampaign('Winter in Stonetop', 'run')
    created.campaigns.push(gm.id)
    const brannoc = createCharacter(gm.id, 'Brannoc', 'playbook/the-heavy')
    const wren = createCharacter(gm.id, 'Wren', 'playbook/the-fox')
    created.characters.push(brannoc.id, wren.id)
    const read = await readSyncImport(gmFile(gm, [characterEntry(brannoc), characterEntry(wren)]))
    if ('error' in read) throw new Error(read.error)
    expect(read.characters.map((c) => c.name)).toEqual(['Brannoc', 'Wren'])
    expect(read.suggestedMine).toBeUndefined()
    await applySyncImport(read, undefined, { mine: brannoc.id })
    expect((await database.characters.get(brannoc.id))?.viewOnly).toBeUndefined()
    expect((await database.characters.get(wren.id))?.viewOnly).toBe(true)

    // The next file suggests Brannoc; picking Wren instead makes Wren editable, Brannoc stays as it is.
    const next = await readSyncImport(gmFile(gm, [characterEntry(brannoc), characterEntry(wren)]))
    if ('error' in next) throw new Error(next.error)
    expect(next.suggestedMine).toBe(brannoc.id)
    expect(next.characters.find((c) => c.id === wren.id)).toMatchObject({ here: true, viewOnly: true })
    await applySyncImport(next, undefined, { mine: wren.id })
    expect((await database.characters.get(wren.id))?.viewOnly).toBeUndefined()
    expect((await database.characters.get(brannoc.id))?.viewOnly).toBeUndefined()
  })

  it('with "none of them", every new one is view only', async () => {
    const gm = createCampaign('Winter in Stonetop', 'run')
    created.campaigns.push(gm.id)
    const wren = createCharacter(gm.id, 'Wren', 'playbook/the-fox')
    created.characters.push(wren.id)
    const read = await readSyncImport(gmFile(gm, [characterEntry(wren)]))
    if ('error' in read) throw new Error(read.error)
    await applySyncImport(read, undefined, { mine: null })
    expect((await database.characters.get(wren.id))?.viewOnly).toBe(true)
  })
})

describe('deleted stays deleted (#4)', () => {
  it('a character file does not bring a deleted character back, unless "Bring back anyway"', async () => {
    const mine = await playerCampaign('Thursday group')
    const brannoc = createCharacter(mine.id, 'Brannoc', 'playbook/the-heavy')
    created.characters.push(brannoc.id)
    await saveCharacter(database, brannoc)
    const file = makeCharacterFile([brannoc], [], [])
    await deleteCharacter(database, brannoc.id)

    const read = await readCharacterImport(file)
    if ('error' in read) throw new Error(read.error)
    expect(read.deleted).toMatchObject([{ key: syncKey('character', brannoc.id), label: 'Brannoc' }])
    expect(characterImportAsks(read, 1)).toBe(true)
    const result = await applyCharacterImport(read, mine.id, { merge: true })
    expect(result.imported).toBe(0)
    expect(result.summary?.heldBack).toEqual(['Brannoc'])
    expect(await database.characters.get(brannoc.id)).toBeUndefined()
    expect(isDeletedState(await loadSyncState(database, 'character', brannoc.id))).toBe(true)

    const again = await readCharacterImport(file)
    if ('error' in again) throw new Error(again.error)
    const back = await applyCharacterImport(again, mine.id, { merge: true, restore: [syncKey('character', brannoc.id)] })
    expect(back.summary?.restored).toBe(1)
    expect((await database.characters.get(brannoc.id))?.name).toBe('Brannoc')
    const state = await loadSyncState(database, 'character', brannoc.id)
    expect(isDeletedState(state)).toBe(false)
    // Its comeback is newer than the deletion, so it also wins against a device that still has the tombstone.
    expect(state?.stamps['']).toBeDefined()
  })

  it('a deleted note stays out of a campaign file import', async () => {
    const run = createCampaign('My table', 'run')
    await saveCampaign(database, run)
    created.campaigns.push(run.id)
    const note = createNote(run.id, { type: 'gm' }, 'Secret plans', '2026-12-09')
    created.notes.push(note.id)
    await saveNote(database, { ...note, title: 'Secret plans' })
    const file = makeCampaignFile(run, [], [{ ...note, title: 'Secret plans' }], [])
    await deleteNote(database, note.id)

    const read = await readCampaignImport(file)
    if ('error' in read) throw new Error(read.error)
    expect(read.deleted.map((d) => d.label)).toEqual(['Secret plans'])
    expect(campaignImportAsks(read)).toBe(true)
    const { summary } = await applyCampaignImport(read)
    expect(summary.heldBack).toEqual(['Secret plans'])
    expect(await database.notes.get(note.id)).toBeUndefined()
  })

  it('a deleted campaign stays deleted as a whole; brought back, its characters come with it', async () => {
    const run = createCampaign('Old table', 'run')
    created.campaigns.push(run.id)
    await saveCampaign(database, run)
    const wren = createCharacter(run.id, 'Wren', 'playbook/the-fox')
    created.characters.push(wren.id)
    await saveCharacter(database, wren)
    const file = makeCampaignFile(run, [wren], [], [])
    await deleteCampaign(database, run.id)

    const read = await readCampaignImport(file)
    if ('error' in read) throw new Error(read.error)
    expect(read.deleted).toHaveLength(1)
    expect(read.deleted[0].keys.sort()).toEqual([syncKey('campaign', run.id), syncKey('character', wren.id)].sort())
    const kept = await applyCampaignImport(read)
    expect(kept.stayedDeleted).toBe(true)
    expect(await database.campaigns.get(run.id)).toBeUndefined()
    expect(await database.characters.get(wren.id)).toBeUndefined()

    await applyCampaignImport(read, [], { restore: [syncKey('campaign', run.id)] })
    expect((await database.campaigns.get(run.id))?.name).toBe('Old table')
    expect((await database.characters.get(wren.id))?.name).toBe('Wren')
  })

  it("the GM's file does not bring back a character the player deleted", async () => {
    const mine = await playerCampaign('Thursday group')
    const brannoc = createCharacter(mine.id, 'Brannoc', 'playbook/the-heavy')
    const wren = createCharacter(mine.id, 'Wren', 'playbook/the-fox')
    created.characters.push(brannoc.id, wren.id)
    await saveCharacter(database, brannoc)
    await saveCharacter(database, { ...wren, viewOnly: true })
    await deleteCharacter(database, wren.id)
    const gm = { id: 'campaign-gm-del', name: 'Thursday group' }
    const read = await readSyncImport(gmFile(gm, [characterEntry({ ...brannoc, campaignId: gm.id }), characterEntry({ ...wren, campaignId: gm.id })]))
    if ('error' in read) throw new Error(read.error)
    expect(read.target?.id).toBe(mine.id)
    expect(read.deleted.map((d) => d.label)).toEqual(['Wren'])
    expect(read.characters.find((c) => c.id === wren.id)?.deleted).toBe(true)
    const { summary } = await applySyncImport(read, undefined, { mine: brannoc.id })
    expect(summary.heldBack).toEqual(['Wren'])
    expect(await database.characters.get(wren.id)).toBeUndefined()
  })
})

describe('backups and deleted records (#4)', () => {
  it('a restored backup leaves what was deleted here deleted unless ticked, and carries its tombstones', async () => {
    const mine = await playerCampaign('Thursday group')
    const brannoc = createCharacter(mine.id, 'Brannoc', 'playbook/the-heavy')
    created.characters.push(brannoc.id)
    await saveCharacter(database, brannoc)
    const backup = makeBackupFile({ campaigns: [mine], characters: [brannoc], notes: [], library: [], deleted: [{ type: 'character', id: 'gone-elsewhere', stamp: makeStamp(Date.now(), 'd-other') }] })
    created.characters.push('gone-elsewhere')
    await deleteCharacter(database, brannoc.id)

    const read = await readBackupRestore(backup)
    if ('error' in read) throw new Error(read.error)
    expect(read.deleted.map((d) => d.label)).toEqual(['Brannoc'])
    await applyBackupRestore(read, 'keep')
    expect(await database.characters.get(brannoc.id)).toBeUndefined()
    // The backup's own tombstone is kept for a record this device never had.
    expect(isDeletedState(await loadSyncState(database, 'character', 'gone-elsewhere'))).toBe(true)

    await applyBackupRestore(read, 'keep', [syncKey('character', brannoc.id)])
    expect((await database.characters.get(brannoc.id))?.name).toBe('Brannoc')
    expect(isDeletedState(await loadSyncState(database, 'character', brannoc.id))).toBe(false)
  })

  it('a backup holds the tombstones of this device', async () => {
    const mine = await playerCampaign('Thursday group')
    const wren = createCharacter(mine.id, 'Wren', 'playbook/the-fox')
    created.characters.push(wren.id)
    await saveCharacter(database, wren)
    await deleteCharacter(database, wren.id)
    const content = await readEverything(database)
    expect(content.deleted?.some((d) => d.type === 'character' && d.id === wren.id)).toBe(true)
    // And an older backup without them still reads.
    const old = readBackupFile(JSON.stringify({ format: 'stonetop-companion/backup', version: 1, exportedAt: '2026-12-01T00:00:00.000Z', campaigns: [], characters: [], notes: [], library: [] }))
    expect(old.deleted).toBeUndefined()
  })
})
