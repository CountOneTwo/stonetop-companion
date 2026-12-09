// Checks stamps in files and the sync file (src/core/syncFile.ts, Phase 11.1–11.3): old files still
// read and merge, an older app refuses a newer format, renamed ids move with their stamps, and nothing
// GM-only goes into what players get.
import { describe, expect, it } from 'vitest'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter, setBlockValue } from '../../src/core/characters'
import { makeCharacterFile, readCharacterFile } from '../../src/core/characterFile'
import { makeCampaignFile, readCampaignFile, fileKind } from '../../src/core/exports'
import { makeStamp, valuePath, type Stamped } from '../../src/core/merge'
import { newSteading, makeSteadingFile, readSteadingFileWithSync } from '../../src/core/steading'
import { mergeRecord } from '../../src/core/syncState'
import {
  campaignPart,
  campaignPartsForPlayers,
  campaignPartsFromPlayer,
  makeSyncFile,
  migrateStampedCharacter,
  readSyncFile,
  readSyncPart,
  stampedFromFile,
  SyncFileError,
  syncFileFormat,
} from '../../src/core/syncFile'
import type { Campaign, Character } from '../../src/core/model'
import type { Renames } from '../../src/core/idMigration'

const at = (minute: number, device: string) => makeStamp(Date.UTC(2026, 11, 12, 20, minute), device)
const writer = { device: 'd-gm', role: 'gm' as const }

describe('stamps in the existing files', () => {
  it('a character file carries the stamps and reads back; one without them still reads (old files)', () => {
    const character = createCharacter('c', 'Brannoc', 'playbook/the-heavy')
    const sync = { writer, appVersion: '1', contentVersion: 'abc', records: { [`character:${character.id}`]: { stamps: { '/name': at(1, 'd-gm') }, base: at(0, ''), seen: { 'd-gm': at(1, 'd-gm') } } } }
    const read = readCharacterFile(makeCharacterFile([character], [], [], sync))
    expect(read.sync?.records[`character:${character.id}`].stamps['/name']).toBe(at(1, 'd-gm'))
    expect(read.sync?.writer).toEqual(writer)
    const old = readCharacterFile(makeCharacterFile([character]))
    expect(old.sync).toBeUndefined()
    expect(old.characters).toHaveLength(1)
  })

  it('a damaged sync part is ignored, not the file (it merges as an old one)', () => {
    expect(readSyncPart({ writer: { device: 'x', role: 'boss' }, records: {} })).toBeUndefined()
    expect(readSyncPart({ writer, records: { a: { stamps: 'nope' } } })?.records).toEqual({})
  })

  it('a campaign file and a steading file carry stamps too, and still read without them', () => {
    const campaign = createCampaign('Winter', 'run')
    const read = readCampaignFile(makeCampaignFile(campaign, [], [], [], { writer, appVersion: '1', contentVersion: 'c', records: {} }))
    expect(read.sync?.writer.role).toBe('gm')
    expect(readCampaignFile(makeCampaignFile(campaign, [], [], [])).sync).toBeUndefined()
    const steading = readSteadingFileWithSync(makeSteadingFile('Winter', newSteading(), { writer, appVersion: '1', contentVersion: 'c', records: { steading: { stamps: { '/surplus': at(2, 'd-gm') }, base: at(0, ''), seen: {} } } }))
    expect(steading?.sync?.records.steading.stamps['/surplus']).toBe(at(2, 'd-gm'))
    expect(readSteadingFileWithSync(makeSteadingFile('Winter', newSteading()))?.sync).toBeUndefined()
  })

  it('a record from an old file counts as changed when it was last saved', () => {
    const character = { ...createCharacter('c', 'B', 'playbook/the-heavy'), updatedAt: '2026-12-01T10:00:00.000Z' }
    expect(stampedFromFile(character, undefined).base).toBe('2026-12-01T10:00:00.000Z@')
    expect(stampedFromFile({ id: 'x' } as unknown as Character, undefined, '2026-12-02T00:00:00.000Z').base).toBe('2026-12-02T00:00:00.000Z@')
  })
})

describe('the sync file', () => {
  const campaign = createCampaign('Winter', 'run')
  const character = setBlockValue(createCharacter(campaign.id, 'Brannoc', 'playbook/the-heavy'), 'playbook/the-heavy#hp', 9).character
  const file = () =>
    makeSyncFile({
      appVersion: '1',
      contentVersion: 'c1',
      writer,
      writtenAt: '2026-12-12T20:00:00.000Z',
      campaign: { id: campaign.id, name: campaign.name },
      for: 'players',
      records: [{ type: 'character', record: character, stamps: { [valuePath('playbook/the-heavy#hp')]: at(5, 'd-gm') }, base: at(0, ''), seen: {} }],
    })

  it('reads back what was written, and is told apart from other files', () => {
    const read = readSyncFile(file())
    expect(fileKind(file())).toBe('sync')
    expect(read.records[0].record).toEqual(character)
    expect(read.records[0].stamps).toEqual({ [valuePath('playbook/the-heavy#hp')]: at(5, 'd-gm') })
    expect(read.for).toBe('players')
  })

  it('an older app refuses a newer format instead of damaging anything', () => {
    const newer = JSON.stringify({ ...JSON.parse(file()), version: 2 })
    expect(() => readSyncFile(newer)).toThrow(SyncFileError)
    try {
      readSyncFile(newer)
    } catch (error) {
      expect((error as SyncFileError).reason).toBe('newer-version')
    }
  })

  it('refuses a damaged file as a whole', () => {
    const data = JSON.parse(file())
    data.records.push({ type: 'character', record: { id: 'x' }, stamps: {}, base: '', seen: {} })
    expect(() => readSyncFile(JSON.stringify(data))).toThrow(SyncFileError)
    expect(() => readSyncFile('{')).toThrow(SyncFileError)
    expect(() => readSyncFile(JSON.stringify({ format: 'other' }))).toThrow(SyncFileError)
    expect(syncFileFormat).toBe('stonetop-companion/sync')
  })
})

describe('renamed ids (renamedIds.json) before merging', () => {
  const renames: Renames = {
    options: [{ reference: 'insert/x#line', from: 'both', to: ['one', 'two'] }],
    references: [{ from: 'move/old#box', to: 'move/new#box' }],
    entries: [{ from: 'item/old-axe', to: 'item/axe' }],
  }

  it('moves stamps along with the values they belong to', () => {
    const character = { ...createCharacter('c', 'B', 'playbook/the-heavy'), values: { 'move/old#box': true, 'move/old#box:text': 'x', 'insert/x#line': ['both'], 'item/old-axe#uses': 1 } }
    const stamped: Stamped<Character> = {
      record: character,
      stamps: { [valuePath('move/old#box')]: at(1, 'p'), [valuePath('move/old#box:text')]: at(2, 'p'), [valuePath('insert/x#line')]: at(3, 'p'), [valuePath('item/old-axe#uses')]: at(4, 'p'), '/name': at(5, 'p') },
      base: at(0, ''),
      seen: {},
    }
    const migrated = migrateStampedCharacter(stamped, renames)
    expect(migrated.record.values).toEqual({ 'move/new#box': true, 'move/new#box:text': 'x', 'insert/x#line': ['one', 'two'], 'item/axe#uses': 1 })
    expect(migrated.stamps).toEqual({ [valuePath('move/new#box')]: at(1, 'p'), [valuePath('move/new#box:text')]: at(2, 'p'), [valuePath('insert/x#line')]: at(3, 'p'), [valuePath('item/axe#uses')]: at(4, 'p'), '/name': at(5, 'p') })
  })

  it('a newer app (renamed ids) and an older copy merge without losing the tick', () => {
    // This device already has the new id; the file from an older app still has the old one, ticked later.
    const here: Stamped<Character> = { record: { ...createCharacter('c', 'B', 'playbook/the-heavy'), id: 'same', values: { 'move/new#box': false } }, stamps: { [valuePath('move/new#box')]: at(1, 'me') }, base: at(0, ''), seen: {} }
    const old: Stamped<Character> = { record: { ...here.record, values: { 'move/old#box': true } }, stamps: { [valuePath('move/old#box')]: at(3, 'them') }, base: at(0, ''), seen: {} }
    const merged = mergeRecord('character', here, migrateStampedCharacter(old, renames)).merged.record
    expect(merged.values).toEqual({ 'move/new#box': true })
  })
})

describe('what players get', () => {
  it('only the campaign parts named, with only their stamps: never boards, the fight or the role', () => {
    const campaign: Campaign = { ...createCampaign('Winter', 'run'), boards: [{ id: 'b', name: 'Secret', group: '', cards: [], lines: [] }], opponents: [], steading: newSteading() }
    const stamped: Stamped<Campaign> = { record: campaign, stamps: { '/boards/b/name': at(1, 'gm'), '/steading/surplus': at(2, 'gm'), '/name': at(3, 'gm') }, base: at(0, ''), seen: {} }
    const forPlayers = campaignPart(stamped, campaignPartsForPlayers)
    expect(Object.keys(forPlayers.record).sort()).toEqual(['id', 'name', 'steading'])
    expect(Object.keys(forPlayers.stamps).sort()).toEqual(['/name', '/steading/surplus'])
    expect(JSON.stringify(forPlayers)).not.toContain('Secret')
    const fromPlayer = campaignPart(stamped, campaignPartsFromPlayer)
    expect(Object.keys(fromPlayer.record).sort()).toEqual(['id', 'steading'])
  })

  it('a part merges into the whole campaign without touching what it leaves out', () => {
    const campaign: Campaign = { ...createCampaign('Winter', 'run'), boards: [{ id: 'b', name: 'Secret', group: '', cards: [], lines: [] }], steading: newSteading() }
    const here: Stamped<Campaign> = { record: campaign, stamps: { '/boards/b/name': at(1, 'gm') }, base: at(0, ''), seen: {} }
    const playerSteading = { ...newSteading(), surplus: 4 }
    const part: Stamped<Campaign> = { record: { id: 'other-id', steading: playerSteading } as unknown as Campaign, stamps: { '/steading/surplus': at(5, 'p') }, base: at(0, ''), seen: {} }
    const { merged, taken } = mergeRecord('campaign', here, part)
    expect(merged.record.boards).toEqual(campaign.boards)
    expect(merged.record.name).toBe('Winter')
    expect(merged.record.id).toBe(campaign.id)
    expect(merged.record.steading?.surplus).toBe(4)
    expect(taken.map((c) => c.path)).toEqual(['/steading/surplus'])
  })
})
