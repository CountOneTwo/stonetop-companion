// Saving what is typed (review 2026-12-09, findings 2 and 8): after a pause, on leaving the field, when
// the field goes away and when the page is hidden; a steading reload never drops unsaved typing.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPendingSaves, saveNumberWhileTyping, saveWhileTyping, typingPause } from '../../src/ui/pendingSaves'

/** A stand-in text field: events and a value. */
function field(value = ''): HTMLInputElement {
  return Object.assign(new EventTarget(), { value }) as unknown as HTMLInputElement
}
const type = (node: HTMLInputElement, text: string) => {
  node.value = text
  node.dispatchEvent(new Event('input'))
}

describe('saveWhileTyping', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('saves after a pause in typing, once', () => {
    const saved: string[] = []
    const node = field()
    saveWhileTyping(node, (text) => saved.push(text))
    type(node, 'B')
    type(node, 'Br')
    vi.advanceTimersByTime(typingPause - 1)
    expect(saved).toEqual([])
    type(node, 'Bra')
    vi.advanceTimersByTime(typingPause)
    expect(saved).toEqual(['Bra'])
    node.dispatchEvent(new Event('blur'))
    expect(saved).toEqual(['Bra'])
  })

  it('saves at once when the field goes away (the phone\'s back button) or the page is hidden', () => {
    const saved: string[] = []
    const node = field()
    const action = saveWhileTyping(node, (text) => saved.push(text))
    type(node, 'A long backstory')
    flushPendingSaves()
    expect(saved).toEqual(['A long backstory'])
    type(node, 'A long backstory, and more')
    action.destroy()
    expect(saved).toEqual(['A long backstory', 'A long backstory, and more'])
    vi.advanceTimersByTime(typingPause * 2)
    expect(saved).toHaveLength(2)
  })

  it('saves to the newest target it was given', () => {
    const saved: string[] = []
    const node = field()
    const action = saveWhileTyping(node, (text) => saved.push(`a:${text}`))
    action.update((text) => saved.push(`b:${text}`))
    type(node, 'x')
    node.dispatchEvent(new Event('change'))
    expect(saved).toEqual(['b:x'])
  })
})

describe('steadings (finding 8)', () => {
  it('a reload while typing is not saved yet keeps the typing, and it is saved when the page is hidden', async () => {
    const { steadings } = await import('../../src/ui/steadings.svelte')
    const { database } = await import('../../src/ui/database')
    const { createCampaign } = await import('../../src/core/campaigns')
    const campaign = createCampaign('Steading race', 'run')
    await database.campaigns.put(campaign)
    await steadings.load(campaign.id)
    const s = steadings.current[campaign.id]
    steadings.change(campaign.id, { ...s, notes: 'typed just now' }, true)
    await steadings.load(campaign.id)
    expect(steadings.current[campaign.id].notes).toBe('typed just now')
    flushPendingSaves()
    await new Promise((r) => setTimeout(r, 20))
    expect((await database.campaigns.get(campaign.id))?.steading?.notes).toBe('typed just now')
    await database.campaigns.delete(campaign.id)
  })
})

describe('saveNumberWhileTyping (HP, coins)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('saves a typed number after a pause, without leaving the field; an emptied field saves nothing', () => {
    const saved: number[] = []
    const node = field('14')
    saveNumberWhileTyping(node, (value) => saved.push(value))
    type(node, '')
    vi.advanceTimersByTime(typingPause)
    expect(saved).toEqual([])
    type(node, '9')
    vi.advanceTimersByTime(typingPause)
    expect(saved).toEqual([9])
  })
})
