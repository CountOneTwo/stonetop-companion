import { describe, expect, it } from 'vitest'
import { bookEntries, getEntry } from '../../src/content/library'
import { campaignEntriesUsed, CampaignFileError, fileKind, forPlayer, goesOnCharacter, makeCampaignFile, makeGiveFile, readCampaignFile } from '../../src/core/exports'
import { newFromTemplate, readLibraryFileInfo, type TemplateWords } from '../../src/core/libraryEntries'
import { buildMonster, newAnswers } from '../../src/core/monsterMaking'
import { makeCharacterFile } from '../../src/core/characterFile'
import type { Campaign, Character, Entry, Note } from '../../src/core/model'

const words = new Proxy({}, { get: (_, key) => String(key) }) as TemplateWords
const minor = (): Entry => newFromTemplate('minor-arcanum', 'Flaming Sword', words)

describe('give to player (step 6.6)', () => {
  it('leaves the hidden parts out and goes by the unknown name', () => {
    const entry = minor()
    const given = forPlayer(entry, false)
    expect(given.name.en).toBe('looksLike')
    expect(JSON.stringify(given)).not.toContain('Flaming Sword')
    expect(JSON.stringify(given)).not.toContain('"power"')
    // One placeholder says something is hidden.
    expect(given.blocks.filter((b) => b.hidden)).toHaveLength(1)
    expect(given.id).toBe(entry.id)
  })

  it('reveals everything when asked', () => {
    const given = forPlayer(minor(), true)
    expect(given.name.en).toBe('Flaming Sword')
    expect(given.blocks.some((b) => b.hidden)).toBe(false)
    expect(JSON.stringify(given)).toContain('power')
  })

  it('never gives a monster’s creation answers', () => {
    const monster = buildMonster({ ...newAnswers(), name: 'Grub' }, undefined)
    expect(forPlayer(monster, true).making).toBeUndefined()
    expect(forPlayer(monster, false).making).toBeUndefined()
  })

  it('makes a library file that reads back with what it says about itself', () => {
    const text = makeGiveFile(minor(), false)
    expect(fileKind(text)).toBe('library')
    const read = readLibraryFileInfo(text)
    expect(read).toMatchObject({ given: true, revealed: false })
    expect(read.entries).toHaveLength(1)
  })

  it('can give a book arcanum (only its id matters on the other side)', () => {
    const entry = [...bookEntries.values()].find((e) => e.kind === 'arcanum')!
    const read = readLibraryFileInfo(makeGiveFile(entry, true))
    expect(read.entries[0].id).toBe(entry.id)
    expect(goesOnCharacter(read.entries[0])).toBe(true)
  })
})

describe('campaign file (step 6.6)', () => {
  const campaign: Campaign = { id: 'c1', name: 'Ford', role: 'run', createdAt: '', updatedAt: '' }
  const character = { id: 'p1', campaignId: 'old', name: 'Ann', playbookId: 'playbook/the-heavy', values: {}, insertIds: [], inventory: [] } as unknown as Character
  const note: Note = { id: 'n1', kind: 'note', campaignId: 'c1', owner: { type: 'gm' }, title: 'S1', sessionDate: '2026-12-07', text: '', linkedEntryIds: [], createdAt: '', updatedAt: '' }

  it('writes and reads everything, joined to the campaign', () => {
    const monster = buildMonster({ ...newAnswers(), name: 'Grub' }, undefined)
    const text = makeCampaignFile(campaign, [character], [note], [monster])
    expect(fileKind(text)).toBe('campaign')
    const read = readCampaignFile(text)
    expect(read.campaign.name).toBe('Ford')
    expect(read.characters[0].campaignId).toBe('c1')
    expect(read.notes).toHaveLength(1)
    expect(read.library[0].id).toBe(monster.id)
  })

  it('refuses other files', () => {
    expect(() => readCampaignFile('nope')).toThrow(CampaignFileError)
    expect(() => readCampaignFile(makeCharacterFile([character]))).toThrow(CampaignFileError)
    expect(() => readCampaignFile(JSON.stringify({ format: 'stonetop-companion/campaign', version: 99 }))).toThrow(CampaignFileError)
  })

  it('finds the custom entries used by opponents, board cards and notes', () => {
    const a = buildMonster({ ...newAnswers(), name: 'A' }, 'monster/custom-a')
    const b = buildMonster({ ...newAnswers(), name: 'B' }, 'monster/custom-b')
    const c = buildMonster({ ...newAnswers(), name: 'C' }, 'monster/custom-c')
    const all = new Map([a, b, c].map((e) => [e.id, e as Entry]))
    const used = campaignEntriesUsed(
      { ...campaign, opponents: [{ id: 'o', entryId: a.id, name: a.name, hp: 1, armor: 0, damage: [], note: '' }], boards: [{ id: 'b', name: 'B', group: '', cards: [{ id: 'k', kind: 'entry', ref: b.id, x: 0, y: 0, width: 200, collapsed: true }], lines: [] }] },
      [],
      [{ ...note, linkedEntryIds: [c.id, 'move/defy-danger'] }],
      (id) => all.get(id) ?? getEntry(id),
    )
    expect(used.map((e) => e.id).sort()).toEqual(['monster/custom-a', 'monster/custom-b', 'monster/custom-c'])
  })
})
