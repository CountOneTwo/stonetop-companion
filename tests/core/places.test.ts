// Places (step 8.6): Book II's regions and sites converted, their tables, hidden parts, groups and auto-link.
import { describe, expect, it } from 'vitest'
import type { Entry, TextBlock } from '../../src/core/model'
import { attachSuggestions, isRegion, loreGroups, newLocation, placeGroups, placeTables, regionOf, tableComplete, withPicks } from '../../src/core/places'
import { forPlayer } from '../../src/core/exports'
import { rollTable } from '../../src/core/monsterOptions'
import { convertPlace } from '../../tools/converter/places'

const files = import.meta.glob<{ entries: Entry[] }>('../../src/content/book*/*.json', { eager: true, import: 'default' })
const all = Object.values(files).flatMap((f) => f.entries)
const places = all.filter((e) => e.kind === 'place')
const place = (id: string) => places.find((p) => p.id === id)!
const ids = new Set(all.map((e) => e.id))

describe('Book II places', () => {
  it('has every region and site, regions with their sites listed', () => {
    expect(places).toHaveLength(29)
    expect(places.filter(isRegion).map((p) => p.id)).toContain('place/the-steplands')
    expect(regionOf(place('place/barrier-pass'))).toBe('place/the-whitefang-mountains')
    const sites = place('place/the-great-wood').blocks.find((b) => b.id === 'sites')
    expect(sites?.type === 'entry-list' && sites.entryIds).toEqual(expect.arrayContaining(['place/the-golden-oak', 'place/vor-svetelik', 'place/the-stream']))
  })

  it('reads every table whole, each row with its roll', () => {
    const tables = places.flatMap(placeTables)
    expect(tables.length).toBeGreaterThan(140)
    expect(tables.filter((t) => !tableComplete(t))).toEqual([])
    const terrain = placeTables(place('place/the-steplands'))[0]
    expect(terrain.die).toBe(12)
    expect(terrain.options.map((o) => o.roll)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8-9', '10', '11-12'])
    const picked = rollTable(terrain, () => 0.6) // 1 + floor(7.2) = 8 → "8-9"
    expect(picked).toEqual(['table-1-row-8'])
  })

  it('takes several picks per table, and a roll adds one row (9.5)', () => {
    const terrain = placeTables(place('place/the-steplands'))[0]
    expect(terrain).toMatchObject({ adds: true, pick: terrain.options.length })
    expect(rollTable(terrain, () => 0.6)).toEqual(['table-1-row-8'])
    // Old picks are kept by row id: still an option of the table.
    expect(terrain.options.map((o) => o.id)).toContain('table-1-row-8')
  })

  it('makes a table printed inside a row a table of its own under that row (9.5)', () => {
    const tables = placeTables(place('place/ustrina'))
    const dozen = tables.find((t) => t.id === 'table-2-row-1/nested')!
    expect(dozen).toMatchObject({ under: 'table-2-row-1', die: 6, adds: true })
    expect(dozen.options.map((o) => o.roll)).toEqual(['1', '2', '3', '4', '5', '6'])
    expect(dozen.options[0].text).toEqual({ en: '… children/infants/newborns', de: '… Kinder/Säuglinge/Neugeborene' })
    const row = tables.find((t) => t.id === 'table-2')!.options.find((o) => o.id === 'table-2-row-1')!
    expect(row.text?.en).toBe('A dozen or so... (roll 1d6 or pick)')
    const oak = placeTables(place('place/the-golden-oak')).find((t) => t.id === 'table-2-row-6/nested')!
    expect(oak.options.map((o) => o.roll)).toEqual(['1-7', '8-11', '12'])
    expect(oak.options[2].text?.de).toBe('<b>Dinge in der Tiefe</b> (Things Below; Seite 412)')
    expect(tableComplete(oak)).toBe(true)
    // "(roll 1d6 for condition)" with nothing listed after it is no table.
    expect(placeTables(place('place/blackwater-lake')).some((t) => t.under)).toBe(false)
    expect(places.flatMap(placeTables).filter((t) => t.under)).toHaveLength(4)
  })

  it('hides the GM-only sections, and Give to player leaves them out unless revealed', () => {
    const pass = place('place/barrier-pass')
    const secrets = pass.blocks.findIndex((b) => b.type === 'text' && b.style === 'heading' && b.text.en === 'Secrets')
    expect(pass.blocks[secrets].hidden).toBe(true)
    expect(pass.blocks[secrets + 1].hidden).toBe(true)
    const questions = pass.blocks.find((b) => b.type === 'text' && b.text.en === 'Questions')
    expect(questions?.hidden).toBeUndefined()
    const given = forPlayer(pass, false)
    expect(given.blocks.filter((b) => b.hidden).map((b) => b.id)).toEqual(['hidden'])
    expect(given.blocks.some((b) => b.type === 'text' && b.text.en === 'Secrets')).toBe(false)
    expect(forPlayer(pass, true).blocks.some((b) => b.hidden)).toBe(false)
    // A book place reaches the player as their own copy (the book's, with its secrets, is on every device).
    expect(given).toMatchObject({ id: 'place/given-barrier-pass', source: { type: 'custom' } })
    expect(forPlayer({ ...pass, picks: { 'table-1': ['x'] } }, true).picks).toBeUndefined()
  })

  it('links its own monsters instead of repeating their stats, and the monsters and arcana it names', () => {
    const pass = place('place/barrier-pass')
    expect(pass.blocks.some((b) => b.type === 'text' && /<b>HP<\/b>/.test(b.text.en))).toBe(false)
    expect(pass.links).toEqual(expect.arrayContaining(['monster/guardian', 'monster/monk', 'monster/novice', 'monster/adept', 'monster/khyagseng']))
    for (const p of places) for (const id of p.links) expect(ids.has(id), `${p.id} → ${id}`).toBe(true)
  })

  it('has German for every text', () => {
    const missing = places.flatMap((p) => p.blocks.filter((b): b is TextBlock => b.type === 'text' && !b.text.de).map((b) => `${p.id}#${b.id}`))
    expect(missing).toEqual([])
  })
})

describe('place parsing', () => {
  const source = [
    '# Somewhere · Book II, pp. 10–11',
    'PAGE\t10',
    'P\tIntro with a <b>wolf</b> (page 209).',
    'H2\tTerrain',
    'P\t1d6 terrain',
    'HR',
    'P\t1-3 Meadow',
    'P\t4 A thing, broken over',
    'P\tWhich goes on here',
    'P\t5 Cliff (roll d4)',
    'P\t1-2 … high',
    'P\t3-4 … low',
    'P\t6 Cave',
    'H2\tSecrets',
    'B\tA secret',
    'ICON\ticons/beast.svg',
    'H3\tGrey Wolf',
    'P\t<i>Group</i>, <i>stealthy</i>',
    'P\t<b>HP</b> 6; <b>Armor</b> 1',
    'P\t• Bite',
    'H2\tPeople',
    'VR\tA goat\t2',
  ].join('\n')
  const { entry, values } = convertPlace(source, 'test.txt', 'somewhere', new Map([['grey-wolf', 'monster/grey-wolf']]))

  it('reads a table, joining broken rows and a list inside a row', () => {
    const rows = entry.blocks.filter((b): b is TextBlock => b.type === 'text' && b.id.startsWith('table-1-row-')).map((b) => b.text.en)
    expect(rows).toEqual(['1-3 Meadow', '4 A thing, broken over Which goes on here', '5 Cliff (roll d4) 1-2 … high 3-4 … low', '6 Cave'])
  })

  it('hides a GM-only section until the next heading, and links the stat block', () => {
    const list = entry.blocks.find((b) => b.type === 'entry-list')
    expect(list?.type === 'entry-list' && list.entryIds).toEqual(['monster/grey-wolf'])
    expect(list?.hidden).toBe(true)
    const people = entry.blocks.find((b) => b.type === 'text' && b.text.en === 'People')
    expect(people?.hidden).toBeUndefined()
    expect([...values.values()]).toEqual(['2'])
  })
})

describe('place tools', () => {
  it('groups places: loose ones first, then each region with its sites', () => {
    const groups = placeGroups(places, (e) => e.name.en)
    expect(groups[0].region).toBeUndefined()
    expect(groups[0].places.map((p) => p.id)).toEqual(expect.arrayContaining(['place/the-village-of-stonetop', 'place/the-makers-roads']))
    const wood = groups.find((g) => g.region?.id === 'place/the-great-wood')!
    expect(wood.places[0].id).toBe('place/the-great-wood')
    expect(wood.places.length).toBeGreaterThan(5)
  })

  it('suggests what a place mentions, minus what is attached', () => {
    const pass = place('place/barrier-pass')
    const suggested = attachSuggestions(pass, ['monster/guardian'], (id) => ids.has(id))
    expect(suggested).not.toContain('monster/guardian')
    expect(suggested).toContain('monster/monk')
    expect(attachSuggestions(all.find((e) => e.kind === 'monster'), [], () => true)).toEqual([])
  })

  it('makes a location of your own, and keeps picks per table', () => {
    const own = newLocation('  The mill ', { text: 'Grain and gossip.' })
    expect(own).toMatchObject({ kind: 'place', source: { type: 'custom' }, name: { en: 'The mill' } })
    expect(withPicks({ a: ['x'] }, 'b', ['y'])).toEqual({ a: ['x'], b: ['y'] })
    expect(withPicks({ a: ['x'] }, 'a', [])).toEqual({})
  })
})

describe('Lore entries (9.6)', () => {
  const lore = all.filter((e) => e.kind === 'lore')
  const one = (id: string) => lore.find((e) => e.id === id)!

  it('has the chapters about gods, peoples, the Lords and the powers, not places, appendices or flora', () => {
    expect(lore).toHaveLength(23)
    expect(lore.map((e) => e.id)).toEqual(expect.arrayContaining(['lore/danu-the-earth-mother', 'lore/hillfolk', 'lore/forest-folk', 'lore/rime-lords', 'lore/the-pale-hunter', 'lore/the-crombil', 'lore/gods-and-religion']))
    expect(lore.some((e) => /flora|appendix|welcome/.test(e.id))).toBe(false)
    expect(loreGroups(lore).map((g) => [g.group, g.entries.length])).toEqual([['gods', 5], ['peoples', 5], ['lords', 5], ['powers', 8]])
    expect(one('lore/hillfolk').name.de).toBe('Das Hügelvolk')
  })

  it('hides nothing, and its tables work like the places’ tables', () => {
    expect(lore.flatMap((e) => e.blocks).some((b) => b.hidden)).toBe(false)
    const themes = placeTables(one('lore/danu-the-earth-mother'))[0]
    expect(themes).toMatchObject({ die: 12, adds: true })
    expect(tableComplete(themes)).toBe(true)
    expect(lore.flatMap(placeTables).filter((t) => !tableComplete(t))).toEqual([])
  })

  it('shows a row’s own bullet lines with it (the Makers’ sites)', () => {
    const sites = placeTables(one('lore/the-makers'))[0]
    expect(sites.options).toHaveLength(6)
    expect(sites.options[0].text?.en).toMatch(/^The <b>Forge Lords<\/b> \(page 156\): The <b>Huffel Peaks<\/b> \(page 236\) · <b>Gordin's Delve<\/b>/)
    expect(sites.options[0].text?.de).toContain(' · ')
  })

  it('links the monsters and arcana it names', () => {
    expect(one('lore/the-things-below').links.length).toBeGreaterThan(10)
    expect(attachSuggestions(one('lore/fae'), [], (id) => ids.has(id)).length).toBeGreaterThan(0)
  })
})
