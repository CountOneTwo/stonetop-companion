// The books, browsed by category and A–Z, with the players' spoilers (2026-12-12, the user).
import { describe, expect, it } from 'vitest'
import type { Entry } from '../../src/core/model'
import { browserName, browserSections, hasGmParts, isPlayerSpoiler } from '../../src/core/bookBrowser'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const entryOf = (id: string) => all.find((e) => e.id === id)
const ids = (sections: ReturnType<typeof browserSections>) => sections.flatMap((s) => s.groups.flatMap((g) => g.entries.map((e) => e.id)))

describe('the book browser', () => {
  const sections = browserSections(all, true, 'en', entryOf)
  it('lists every book entry once', () => {
    const listed = ids(sections)
    expect(new Set(listed).size).toBe(listed.length)
    expect(listed.length).toBe(all.filter((e) => e.source.type === 'book' && e.kind !== 'note').length)
  })
  it('has no catch-all section left over', () => {
    expect(sections.map((s) => s.id)).not.toContain('other')
  })
  it('sorts each group A–Z', () => {
    const basic = sections.find((s) => s.id === 'moves')!.groups[0].entries.map((e) => e.name.en)
    expect(basic).toEqual([...basic].sort((a, b) => a.localeCompare(b, 'en')))
  })
  it('groups playbook moves under their playbook', () => {
    const fox = sections.find((s) => s.id === 'playbook-moves')!.groups.find((g) => g.title && 'name' in g.title && g.title.name.en === 'The Fox')
    expect(fox?.entries.length).toBeGreaterThan(10)
  })
  it('keeps major arcana and arcanum moves behind a spoiler for players', () => {
    const major = all.find((e) => e.kind === 'arcanum' && e.tags.includes('major-arcanum'))!
    expect(isPlayerSpoiler(major)).toBe(true)
    expect(isPlayerSpoiler(all.find((e) => e.tags.includes('minor-arcanum'))!)).toBe(false)
    expect(browserName(major, false, 'en')).toBe(major.name.en)
  })
  it('knows entries with GM-only parts', () => {
    expect(all.some((e) => e.kind === 'place' && hasGmParts(e))).toBe(true)
  })
})

describe('arcana names for players', () => {
  it('lists a minor arcanum by its unfound name, the GM sees the true one', () => {
    const minor = all.find((e) => e.id.includes('aalz') || (e.tags.includes('minor-arcanum') && browserName(e, false, 'en') !== e.name.en))!
    expect(browserName(minor, true, 'en')).toBe(minor.name.en)
    expect(browserName(minor, false, 'en')).not.toBe(minor.name.en)
  })
})

describe('artifacts and treasures in the browser', () => {
  const sections = browserSections(all, true, 'en', entryOf)
  it('has them by the chapter they are found in', () => {
    const found = sections.find((s) => s.id === 'found')!
    expect(found.groups.some((g) => g.title && 'name' in g.title && g.title.name.en === 'Fae')).toBe(true)
  })
  it('keeps named artifacts behind the spoiler warning, treasures open', () => {
    expect(isPlayerSpoiler(all.find((e) => e.tags.includes('artifact'))!)).toBe(true)
    expect(isPlayerSpoiler(all.find((e) => e.tags.includes('treasure'))!)).toBe(false)
  })
})
