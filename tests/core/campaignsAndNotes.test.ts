// Checks the rules for campaigns (src/core/campaigns.ts) and notes (src/core/notes.ts).
import { describe, expect, it } from 'vitest'
import { createCampaign, updateCampaign } from '../../src/core/campaigns'
import { createNote, linkEntry, unlinkEntry, updateNote } from '../../src/core/notes'

describe('campaigns', () => {
  it('are created with a role: play or run', () => {
    expect(createCampaign('Winter in Stonetop', 'play').role).toBe('play')
    expect(createCampaign('Tuesday group', 'run').role).toBe('run')
  })

  it('can be renamed and change role', () => {
    const campaign = createCampaign('Winter', 'play')
    const changed = updateCampaign(campaign, { name: 'Winter in Stonetop', role: 'run' })
    expect(changed).toMatchObject({ id: campaign.id, name: 'Winter in Stonetop', role: 'run' })
  })
})

describe('notes', () => {
  it('belong to a character or to the GM', () => {
    const playerNote = createNote('c1', { type: 'character', characterId: 'ch1' }, 'Session 4', '2026-11-28')
    const gmNote = createNote('c1', { type: 'gm' }, 'Prep', '2026-11-28')
    expect(playerNote.owner).toEqual({ type: 'character', characterId: 'ch1' })
    expect(gmNote.owner).toEqual({ type: 'gm' })
    expect(playerNote.text).toBe('')
  })

  it('link to entries, each only once, and can be unlinked', () => {
    let note = createNote('c1', { type: 'gm' }, 'The ford', '2026-11-28')
    note = linkEntry(note, 'monster/almtaker')
    note = linkEntry(note, 'monster/almtaker')
    note = linkEntry(note, 'move/defy-danger')
    expect(note.linkedEntryIds).toEqual(['monster/almtaker', 'move/defy-danger'])
    note = unlinkEntry(note, 'monster/almtaker')
    expect(note.linkedEntryIds).toEqual(['move/defy-danger'])
  })

  it('can change their text', () => {
    const note = createNote('c1', { type: 'gm' }, 'The ford', '2026-11-28')
    expect(updateNote(note, { text: 'Rotten planks' }).text).toBe('Rotten planks')
  })
})

describe('session notes (step 6.7)', () => {
  it('start today, titled by the date until given a title, newest first', async () => {
    const { createNote, newestFirst, noteTitle, todayText } = await import('../../src/core/notes')
    expect(todayText(new Date(2026, 11, 7, 23, 30))).toBe('2026-12-07')
    const a = { ...createNote('c', { type: 'gm' }, '', '2026-12-01'), createdAt: '1' }
    const b = { ...createNote('c', { type: 'gm' }, 'Ford', '2026-12-05'), createdAt: '2' }
    const c = { ...createNote('c', { type: 'gm' }, '', '2026-12-05'), createdAt: '3' }
    expect(a.kind).toBe('note')
    expect(noteTitle(a)).toBe('2026-12-01')
    expect(noteTitle(b)).toBe('Ford')
    expect(newestFirst([a, b, c]).map((n) => n.createdAt)).toEqual(['3', '2', '1'])
  })
})
