// The screens' shared stores (review 2026-12-09, finding 14.3–4): saving in order, saying when it
// fails, saving only what changed, not reloading over typing, and the import's replace or copy.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CharacterSession } from '../../src/ui/characterSession.svelte'
import { fight } from '../../src/ui/fight.svelte'
import { steadings } from '../../src/ui/steadings.svelte'
import { importCharacters } from '../../src/ui/characterFiles'
import { createCampaign } from '../../src/core/campaigns'
import { createCharacter, setBlockValue } from '../../src/core/characters'
import { makeCharacterFile } from '../../src/core/characterFile'
import { newSteading } from '../../src/core/steading'
import { dismissSaveProblem } from '../../src/ui/saveStatus.svelte'
import { database } from '../../src/ui/database'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  dismissSaveProblem()
})

describe('an open character', () => {
  it('saves its changes in order, and says when saving fails', async () => {
    const character = createCharacter('c-stores', 'Wren', 'playbook/the-fox')
    await database.characters.put(character)
    const session = new CharacterSession(character)
    const first = setBlockValue(character, 'x#a', 1)
    const second = setBlockValue(first.character, 'x#a', 2)
    session.apply([first, second])
    await vi.waitFor(async () => expect((await database.characters.get(character.id))?.values['x#a']).toBe(2))

    vi.spyOn(database.characters, 'put').mockRejectedValueOnce(new Error('disk full'))
    session.set('x#a', 3)
    await vi.waitFor(() => expect(session.saveError).toContain('disk full'))
    session.set('x#a', 4)
    await vi.waitFor(() => expect(session.saveError).toBeUndefined())
    await database.characters.delete(character.id)
  })
})

describe('the fight', () => {
  it('saves only the opponents or boards, leaving the steading as saved elsewhere', async () => {
    const campaign = { ...createCampaign('Fight test', 'run'), steading: newSteading() }
    await database.campaigns.put(campaign)
    const release = fight.open(campaign)
    // The steading is changed and saved on its own meanwhile.
    await database.campaigns.update(campaign.id, { steading: { ...newSteading(), surplus: 5 } })
    await fight.set([])
    const saved = await database.campaigns.get(campaign.id)
    expect(saved?.steading?.surplus).toBe(5)
    release()
    await database.campaigns.delete(campaign.id)
  })
})

describe('the steading', () => {
  it('is not read again over typing that is still waiting to be saved', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const campaign = { ...createCampaign('Steading test', 'play'), steading: newSteading() }
    await database.campaigns.put(campaign)
    await steadings.load(campaign.id)
    steadings.change(campaign.id, { ...steadings.current[campaign.id], surplus: 7 }, true)
    await steadings.load(campaign.id)
    expect(steadings.current[campaign.id].surplus).toBe(7)
    vi.advanceTimersByTime(500)
    vi.useRealTimers()
    await vi.waitFor(async () => expect((await database.campaigns.get(campaign.id))?.steading?.surplus).toBe(7))
    await database.campaigns.delete(campaign.id)
  })
})

describe('importing characters', () => {
  const fileOf = (text: string) => ({ text: () => Promise.resolve(text) }) as File

  it('merges into one already here when you say so (Phase 11.2), else brings it in as a copy', async () => {
    const character = createCharacter('c-import', 'Brannoc', 'playbook/the-fox')
    await database.characters.put({ ...character, name: 'Brannoc here' })
    // The file's copy was saved later (an old file without stamps: the newer copy's values win).
    const text = makeCharacterFile([{ ...character, updatedAt: '2099-01-01T00:00:00.000Z' }], [], [])

    vi.stubGlobal('confirm', () => true)
    expect(await importCharacters(fileOf(text), 'c-import')).toMatchObject({ imported: 1, summary: { taken: 1 } })
    expect((await database.characters.get(character.id))?.name).toBe('Brannoc')

    vi.stubGlobal('confirm', () => false)
    await importCharacters(fileOf(text), 'c-import')
    const all = await database.characters.where('campaignId').equals('c-import').toArray()
    expect(all).toHaveLength(2)
    await database.characters.bulkDelete(all.map((c) => c.id))
  })
})
