// "Back up everything" (review 2026-12-09, finding 1): the file holds every campaign (steading, boards,
// fight), character, note and library entry; a damaged file is refused as a whole; restoring can keep
// what's here or replace it.
import { describe, expect, it } from 'vitest'
import { BackupFileError, backupClashes, changeTimes, makeBackupFile, readBackupFile, recordsToRestore, type BackupContent } from '../../src/core/backup'
import { createCampaign, updateCampaign } from '../../src/core/campaigns'
import { fileKind, readCampaignFile, makeCampaignFile, CampaignFileError } from '../../src/core/exports'
import { createNote } from '../../src/core/notes'
import { newSteading } from '../../src/core/steading'
import { newFromTemplate } from '../../src/core/libraryEntries'
import { makeCharacterFile, readCharacterFile, CharacterFileError } from '../../src/core/characterFile'
import { exampleCampaignWithCharacter } from '../exampleData'

const words = { description: 'd', trigger: 't', strongHit: 's', weakHit: 'w', miss: 'm', looksLike: 'l', magical: 'mg', toUnlock: 'u', step: 'st', power: 'p', lastMark: 'lm', mysteries: 'my', consequence: 'c' }

function device(): BackupContent {
  const { campaign, character } = exampleCampaignWithCharacter()
  const run = updateCampaign({ ...createCampaign('The GM table', 'run'), steading: { ...newSteading(), surplus: 4 } }, { boards: [{ id: 'b1', name: 'Map', group: '', cards: [], lines: [] }], opponents: [] })
  const gmNote = { ...createNote(run.id, { type: 'gm' }, 'Session 1', '2026-12-01'), text: 'The crinwin came.' }
  const playerNote = createNote(campaign.id, { type: 'character', characterId: character.id }, '', '2026-12-02')
  const monster = newFromTemplate('item', 'Rope of the GM', words)
  return { campaigns: [campaign, run], characters: [character], notes: [gmNote, playerNote], library: [monster] }
}

describe('backup of everything', () => {
  it('comes back exactly as it went out, campaigns with steading, boards and fight', () => {
    const content = device()
    const text = makeBackupFile(content)
    expect(fileKind(text)).toBe('backup')
    const { exportedAt, ...read } = readBackupFile(text)
    expect(exportedAt).toBeTruthy()
    expect(read).toEqual(content)
    expect(read.campaigns[1].steading?.surplus).toBe(4)
    expect(read.campaigns[1].role).toBe('run')
    // Each character keeps its own campaign.
    expect(read.characters[0].campaignId).toBe(content.campaigns[0].id)
  })

  it('refuses other files, newer versions and damaged records, saying why', () => {
    const reason = (text: string) => {
      try {
        readBackupFile(text)
      } catch (error) {
        return (error as BackupFileError).reason
      }
    }
    expect(reason('not json')).toBe('not-json')
    expect(reason(makeCharacterFile([]))).toBe('not-a-backup')
    expect(reason(JSON.stringify({ format: 'stonetop-companion/backup', version: 99 }))).toBe('newer-version')
    const content = device()
    const broken = JSON.parse(makeBackupFile(content))
    broken.notes[0].owner = undefined
    expect(reason(JSON.stringify(broken))).toBe('damaged')
    const badValue = JSON.parse(makeBackupFile(content))
    badValue.characters[0].values['x#y'] = { nested: true }
    expect(reason(JSON.stringify(badValue))).toBe('damaged')
    const badCampaign = JSON.parse(makeBackupFile(content))
    badCampaign.campaigns[0].role = 'boss'
    expect(reason(JSON.stringify(badCampaign))).toBe('damaged')
  })

  it('counts what is here already, and keeps or replaces it as asked', () => {
    const content = device()
    const here = { campaigns: new Set([content.campaigns[0].id]), characters: new Set([content.characters[0].id]), notes: new Set<string>(), library: new Set<string>() }
    expect(backupClashes(content, here)).toEqual({ clashing: 2, added: 4 })
    const kept = recordsToRestore(content, here, 'keep')
    expect(kept.campaigns.map((c) => c.id)).toEqual([content.campaigns[1].id])
    expect(kept.characters).toEqual([])
    expect(kept.notes).toHaveLength(2)
    expect(recordsToRestore(content, here, 'replace')).toEqual(content)
  })

  it('takes the reminder times from campaigns, characters and notes', () => {
    const times = changeTimes([
      { createdAt: '2026-01-02', updatedAt: '2026-03-01' },
      { createdAt: '2026-01-01', updatedAt: '2026-01-05' },
      { createdAt: '2026-02-01', updatedAt: '2026-04-01' },
    ])
    expect(times).toEqual({ firstChangeAt: '2026-01-01', lastChangeAt: '2026-04-01' })
    expect(changeTimes([])).toEqual({ firstChangeAt: undefined, lastChangeAt: undefined })
  })
})

describe('older files are still read, damaged ones refused whole (finding 9)', () => {
  it('an old "back up all" character file still imports, its notes completed', () => {
    const { character } = exampleCampaignWithCharacter()
    const oldNote = { id: 'n1', campaignId: character.campaignId, owner: { type: 'character', characterId: character.id }, title: 'Old', sessionDate: '2026-11-01', text: 'x', createdAt: '2026-11-01', updatedAt: '2026-11-01' }
    const text = JSON.stringify({ format: 'stonetop-companion/characters', version: 1, exportedAt: '2026-11-02', characters: [character], notes: [oldNote] })
    const read = readCharacterFile(text)
    expect(read.characters).toEqual([character])
    expect(read.notes[0]).toMatchObject({ id: 'n1', kind: 'note', linkedEntryIds: [] })
  })

  it('a character file with a note without owner is refused', () => {
    const { character } = exampleCampaignWithCharacter()
    const text = JSON.stringify({ format: 'stonetop-companion/characters', version: 1, characters: [character], notes: [{ id: 'n1' }] })
    expect(() => readCharacterFile(text)).toThrow(CharacterFileError)
  })

  it('a campaign file with a note without owner is refused before anything is saved', () => {
    const { campaign, character } = exampleCampaignWithCharacter()
    const file = JSON.parse(makeCampaignFile(campaign, [character], [], []))
    file.notes = [{ id: 'n1', text: 'no owner' }]
    expect(() => readCampaignFile(JSON.stringify(file))).toThrow(CampaignFileError)
    file.notes = []
    file.characters[0].values = []
    expect(() => readCampaignFile(JSON.stringify(file))).toThrow(CampaignFileError)
  })
})
