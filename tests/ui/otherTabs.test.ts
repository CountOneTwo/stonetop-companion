// Several copies of the app open on one device (review 2026-12-09, finding 4): a save tells the others
// what changed; an open character, read again, shows the other copy's change unless it is still saving
// its own.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { receiveForTest, reloadWhenIdle } from '../../src/ui/otherTabs'
import { saving } from '../../src/ui/saveStatus.svelte'
import { CharacterSession } from '../../src/ui/characterSession.svelte'
import { createCharacter } from '../../src/core/characters'
import { database } from '../../src/ui/database'
import { holdPendingSave } from '../../src/ui/pendingSaves'

afterEach(() => vi.useRealTimers())

describe('telling other open copies', () => {
  it('announces a save on the shared channel once it is saved', async () => {
    const other = new BroadcastChannel('stonetop-companion')
    const heard = new Promise<unknown>((resolve) => other.addEventListener('message', (e) => resolve(e.data), { once: true }))
    await saving('library', () => Promise.resolve(), ['library', 'x'])
    expect(await heard).toMatchObject({ kind: 'library', id: 'x' })
    other.close()
  })

  it('waits while something here is still being saved or typed', () => {
    vi.useFakeTimers()
    let busy = true
    const reload = vi.fn()
    const release = holdPendingSave(() => {})
    reloadWhenIdle(() => busy, reload)
    busy = false
    vi.advanceTimersByTime(600)
    expect(reload).not.toHaveBeenCalled()
    release()
    vi.advanceTimersByTime(600)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('reads an open character again when another copy changed it', async () => {
    const character = createCharacter('c-tabs', 'Wren', 'playbook/the-fox')
    await database.characters.put(character)
    const session = new CharacterSession(character)
    const stop = session.followOtherTabs()
    const changed = { ...character, values: { ...character.values, 'test#hp': 3 } }
    await database.characters.put(changed)
    receiveForTest('character', character.id)
    await vi.waitFor(() => expect(session.values['test#hp']).toBe(3))
    // Another character's change leaves this one alone.
    receiveForTest('character', 'someone-else')
    stop()
    await database.characters.delete(character.id)
  })
})
