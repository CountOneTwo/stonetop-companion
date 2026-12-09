// Converts a Book II place chapter into one place entry (step 8.6, decided 2026-12-07, the user; see
// docs/BUILD_PLAN.md 8.6, OPEN_QUESTIONS 85–88). The chapter's text in its order:
//   H2                → a heading; the GM-only sections (Secrets, Hooks, Dangers, Discoveries, Mysteries)
//                       are hidden from there to the next H2 (Give to player leaves them out unless revealed)
//   H3, H4, TH, VT    → a sub-heading (bold, applied after the German, so the lines still match)
//   P, B, E, Q, C …   → paragraphs, bullets, questions
//   VR                → a row of a value list: the item, then "· Value" (added after the German)
//   "1d12 terrain"    → a pick-or-roll table: the heading `table-N`, its rows `table-N-row-K`
//   a monster's stats → not repeated: an entry list links the monster entries of the chapter
// A region (with Terrain and Discoveries) ends with an entry list of the sites in it.
import type { Block, Entry, TextBlock } from '../../src/core/model'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug } from './inline'
import { parseSource, type Marker } from './markers'

/** Regions of the World's End: the wide areas, each with Terrain/Discoveries tables (and Lygos, far to the south). */
export const regionFiles = new Set([
  'the-dread-river', 'ferriers-fen', 'the-flats', 'the-foothills', 'the-frozen-wastes', 'the-great-wood', 'huffel-peaks',
  'lygos-and-the-south', 'north-manmarch', 'south-manmarch', 'the-steplands', 'the-whitefang-mountains',
])

/**
 * The region a site lies in. From the regions' own "Places" lists, where they name the site; the
 * others from the site's opening lines (Barrier Pass: "climbing into the Whitefang Mountains";
 * Marshedge on the Fen; Ustrina "deep in the Huffel Peaks"; the Waystones in the Great Wood and the
 * Fen). Stonetop and the Makers' Roads (all across the World's End) stand on their own.
 */
export const siteRegions: Record<string, string> = {
  'the-stream': 'the-great-wood', 'the-golden-oak': 'the-great-wood', 'the-maw': 'the-great-wood', 'red-groves': 'the-great-wood',
  'vor-svetelik': 'the-great-wood', 'waystones': 'the-great-wood',
  'the-ruined-tower': 'the-flats', 'titan-bones': 'the-flats',
  'gordins-delve': 'huffel-peaks', 'the-labyrinth': 'huffel-peaks', 'ustrina': 'huffel-peaks',
  'blackwater-lake': 'the-steplands', 'three-coven-lake': 'the-steplands',
  'barrier-pass': 'the-whitefang-mountains', 'marshedge': 'ferriers-fen',
}

/** Sections for the GM only: hidden on a player's copy (OPEN_QUESTIONS 86). */
export const gmOnlySections = new Set(['Secrets', 'Hooks', 'Dangers', 'Discoveries', 'Mysteries'])

export type PlaceResult = {
  entry: Entry
  flags: Flag[]
  /** Blocks whose text gets "<b>…</b>" around it after the German (sub-headings). */
  subheadings: TextBlock[]
  /** Value rows: the value to add after the text ("· 2") once the German is in. */
  values: Map<TextBlock, string>
}

const tableHeading = /^(\d*)d(\d+)\s+\S/
const tableRow = /^(\d+)(?:\s*[-–]\s*(\d+))?\s+\S/
/** A row of a list inside a row ("1 … children"). */
const subRow = /^\d+(?:\s*[-–]\s*\d+)?\s+(?:…|\.\.\.)/
/** A roll the source broke off its row: "1d10 again" (after "… and roll"), "1d6 or pick)" (after "(roll"). */
const brokenRoll = /^\d*d\d+ (?:again|or pick|twice)\b/
/** A row that brings a list of its own: "… (roll d12)", "… (roll 1d6 or pick)", or broken off at "(roll". */
const announcesList = /\(roll\s*(?:\d*d\d+(?:\s+or pick)?\))?\s*$/

/**
 * `monsterIds`: this chapter's monsters by the slug of their name (their stat blocks are linked, not repeated).
 */
export function convertPlace(text: string, file: string, name: string, monsterIds: Map<string, string>, rowBullets = false): PlaceResult {
  const flags = new FlagList(file)
  const source = parseSource(text)
  const fileSlug = name
  const firstPage = Number(/pp?\.\s*(\d+)/.exec(text.split('\n')[0] ?? '')?.[1]) || undefined
  const markers = source.markers.filter((m) => !['PAGE', 'PB', 'BOX', 'ENDBOX', 'FACE', 'MARK'].includes(m.tag))
  const blocks: Block[] = []
  const subheadings: TextBlock[] = []
  const values = new Map<TextBlock, string>()
  let hidden = false
  let n = 0
  let tables = 0
  const html = (m: Marker | undefined) => cleanInline(m?.args[0] ?? '')
  const push = (style: TextBlock['style'], value: string, id = `text-${++n}`): TextBlock => {
    const block: TextBlock = { id, type: 'text', style, text: english(value), ...(hidden ? { hidden: true } : {}) }
    blocks.push(block)
    return block
  }
  /** A monster's stat block starting at the H3 at `i` (its name, maybe over two H3s, then tag lines, then HP). */
  const statBlockAt = (i: number): { id?: string; name: string; end: number } | undefined => {
    let j = i
    const names: string[] = []
    while (markers[j]?.tag === 'H3') names.push(plainText(markers[j++].args.at(-1) ?? ''))
    let tagLines = 0
    while (markers[j]?.tag === 'P' && /^(<i>|[a-z])/.test(html(markers[j]))) { j++; tagLines++ }
    if (!tagLines || markers[j]?.tag !== 'P' || !/^<b>HP<\/b>/.test(html(markers[j]))) return undefined
    // The monster's lines run to the next divider, icon or heading.
    while (j < markers.length && !['HR', 'ICON', 'H2', 'H3', 'TH'].includes(markers[j].tag)) j++
    const monsterName = names.join(' ')
    return { id: monsterIds.get(slug(monsterName)) ?? monsterIds.get(slug(names.at(-1) ?? '')), name: monsterName, end: j }
  }
  let monsterList: { block: Block & { type: 'entry-list' } } | undefined

  for (let i = 0; i < markers.length; i++) {
    const m = markers[i]
    const value = html(m)
    if (m.tag !== 'H3' && m.tag !== 'HR' && m.tag !== 'ICON') monsterList = undefined
    if (m.tag === 'HR' || m.tag === 'ICON') continue
    if (m.tag === 'H2') {
      hidden = gmOnlySections.has(plainText(value))
      push('heading', value)
      continue
    }
    // A hazard with HP (the Lightning sconce, a danger icon before it) is not a monster: its lines stay text.
    const danger = markers[i - 1]?.tag === 'ICON' && /danger\.svg/.test(markers[i - 1].args[0] ?? '')
    if (m.tag === 'H3' && !danger) {
      const stat = statBlockAt(i)
      if (stat) {
        if (!stat.id) flags.add(`no monster entry for the stat block "${stat.name}"`, m.line, `place/${fileSlug}`)
        else if (monsterList) monsterList.block.entryIds.push(stat.id)
        else {
          const block = { id: `monsters-${++n}`, type: 'entry-list' as const, label: { en: 'Monsters', de: 'Monster' }, entryIds: [stat.id], ...(hidden ? { hidden: true } : {}) }
          blocks.push(block)
          monsterList = { block }
        }
        i = stat.end - 1
        continue
      }
    }
    if (['H3', 'H4', 'TH', 'VT'].includes(m.tag)) {
      monsterList = undefined
      if (value) subheadings.push(push('paragraph', value))
      continue
    }
    if (m.tag === 'VR') {
      const row = push('bullet', cleanInline(m.args[0] ?? ''))
      const worth = cleanInline(m.args[1] ?? '')
      if (worth) values.set(row, worth)
      continue
    }
    if (m.tag === 'P' && tableHeading.test(plainText(value))) {
      // A pick-or-roll table: the heading, then its numbered rows (a row the source broke goes on in a lower-case line).
      const t = ++tables
      push('paragraph', value, `table-${t}`)
      let k = 0
      let j = i + 1
      /** The last row announced a list of its own; the last number the table's own rows reached. */
      let nested = false
      let outerEnd = 0
      /** The next line that counts (dividers skipped). */
      const after = (from: number) => {
        let x = from
        while (markers[x] && (markers[x].tag === 'HR' || markers[x].tag === 'ICON')) x++
        return markers[x]
      }
      const isRow = (line: string) => tableRow.test(plainText(line)) && !tableHeading.test(plainText(line))
      for (; j < markers.length; j++) {
        const next = markers[j]
        if (next.tag === 'HR' || next.tag === 'ICON') continue
        const line = html(next)
        // A row's own bullets (the Makers' sites: "1 The Forge Lords:" then "• The Huffel Peaks", 9.6): lines of
        // their own after the row (`table-N-row-K-item-X`), shown with it (src/core/places.ts placeTables).
        // Lore only (`rowBullets`): the places keep their bullets as before, so their block ids stay.
        if (rowBullets && next.tag === 'B' && k > 0) {
          const items = blocks.filter((b) => b.id.startsWith(`table-${t}-row-${k}-item-`)).length
          push('bullet', line, `table-${t}-row-${k}-item-${items + 1}`)
          continue
        }
        if (next.tag !== 'P') break
        const join = () => {
          const last = blocks.at(-1) as TextBlock
          last.text = english(`${last.text.en} ${line}`)
        }
        // A roll the source broke off its row ("1d6 or pick)" after "(roll").
        if (k > 0 && brokenRoll.test(plainText(line))) {
          join()
          nested = announcesList.test(plainText((blocks.at(-1) as TextBlock).text.en))
          continue
        }
        // A list inside a row ("A dozen or so... (roll 1d6 or pick)" then "1 … children", or "An artifact
        // of... (roll d12)" then "1-7 The Green Lords"): part of that row, while its rows start with "…"
        // or don't go on with the table's numbers.
        const start = Number(tableRow.exec(plainText(line))?.[1])
        if (k > 0 && nested && isRow(line) && (subRow.test(plainText(line)) || start !== outerEnd + 1)) {
          join()
          continue
        }
        if (isRow(line)) {
          push('paragraph', line, `table-${t}-row-${++k}`)
          const m = tableRow.exec(plainText(line))!
          outerEnd = Number(m[2] ?? m[1])
          nested = announcesList.test(plainText(line))
          continue
        }
        // The heading printed again at the top of the next column: the table goes on.
        if (k > 0 && plainText(line) === plainText(value)) continue
        // A row the source broke in two: a lower-case line ("1d10 again" after "… and roll"), or any
        // line followed by another row of this table. Not "(page 438) …": a sidebar's text the source put
        // after a row (Death and the Undying, 9.6).
        const following = after(j + 1)
        const continues = /^(?:[a-z]|\((?!page))/.test(plainText(line)) || (following?.tag === 'P' && (isRow(html(following)) || plainText(html(following)) === plainText(value)))
        if (k > 0 && continues && !tableHeading.test(plainText(line))) {
          join()
          continue
        }
        break
      }
      // "1d4 glass vials containing …" (loot, 9.6): a paragraph that only starts like a table heading.
      if (k === 0) {
        ;(blocks.at(-1) as TextBlock).id = `text-${++n}`
        tables--
      } else if (k < 2) flags.add(`a table with ${k} row(s): "${plainText(value)}"`, m.line, `place/${fileSlug}`)
      i = j - 1
      continue
    }
    if (!value) continue
    const style: TextBlock['style'] = m.tag === 'Q' ? 'question' : ['B', 'B2', 'E', 'C', 'C2', 'CX'].includes(m.tag) ? 'bullet' : 'paragraph'
    push(style, value)
  }

  const region = regionFiles.has(fileSlug)
  const regionOf = siteRegions[fileSlug]
  const entry: Entry = {
    id: `place/${fileSlug}`,
    kind: 'place',
    source: { type: 'book', book: 'II', ...(firstPage ? { page: firstPage } : {}) },
    name: english(source.title),
    tags: ['place', region ? 'place/region' : 'place/site', ...(regionOf ? [`place-region/${regionOf}`] : [])],
    blocks,
    links: [],
  }
  return { entry, flags: flags.flags, subheadings, values }
}

/**
 * Place names the source's German gets wrong as a name (a case ending, a missing article, "Der Eintrag
 * zum Vorgebirge" for "The Foothills"): set by hand (OPEN_QUESTIONS 91).
 */
const germanNames: Record<string, string> = {
  'The Foothills': 'Das Vorgebirge',
  'The Golden Oak': 'Die Goldene Eiche',
  'Huffel Peaks': 'Die Huffelgipfel',
  'The Labyrinth': 'Das Labyrinth',
  'Lygos and the South': 'Lygos und der Süden',
  'The Flats': 'Das Flachland',
  // Lore (9.6).
  'Hillfolk': 'Das Hügelvolk',
  'The Makers': 'Die Erbauer',
  'Green Lords': 'Grüne Herren',
  'Death and the Undying': 'Der Tod und die Untoten',
  'Barrow Builders': 'Hügelgrabbauer',
}

/** After the German: sub-headings in bold, value rows with their value ("· 2"), names fixed. */
export function finishPlace(result: PlaceResult): void {
  const name = germanNames[result.entry.name.en]
  if (name) result.entry.name = { ...result.entry.name, de: name }
  const both = (block: TextBlock, change: (s: string) => string) => {
    block.text = { en: change(block.text.en), ...(block.text.de ? { de: change(block.text.de) } : {}) }
  }
  for (const block of result.subheadings) both(block, (s) => `<b>${s}</b>`)
  for (const [block, worth] of result.values) both(block, (s) => `${s} · ${worth}`)
}

/** A region's sites, as an entry list at its end ("Places in this region"). */
export function addSites(places: Entry[]): void {
  for (const region of places.filter((p) => p.tags.includes('place/region'))) {
    const regionSlug = region.id.slice('place/'.length)
    const sites = places.filter((p) => p.tags.includes(`place-region/${regionSlug}`)).map((p) => p.id)
    if (sites.length) region.blocks.push({ id: 'sites', type: 'entry-list', label: { en: 'Places in this region', de: 'Orte in dieser Region' }, entryIds: sites })
  }
}

/**
 * What a place mentions (auto-link, step 8.6): the monsters and arcana named in bold with their page
 * ("<b>tulpas</b> (page 324)"): on that page, the one whose name matches (singular or plural); the
 * chapter's own monsters too (its entry lists). Stored as the entry's links.
 */
export function linkMentions(place: Entry, monsters: Entry[], arcana: Entry[]): void {
  const links = new Set<string>()
  for (const block of place.blocks) if (block.type === 'entry-list' && block.id !== 'sites') block.entryIds.forEach((id) => links.add(id))
  const stem = (s: string) => slug(s).replace(/(ies)$/, 'y').replace(/(es|s)$/, '').replace(/-(of|the)-/g, '-')
  const words = (s: string) => new Set(stem(s).split('-').filter((w) => w.length > 2))
  const all = [...monsters, ...arcana]
  for (const block of place.blocks) {
    if (block.type !== 'text') continue
    for (const m of block.text.en.matchAll(/<b>([^<]+)<\/b>\s*(?:<b>([^<]+)<\/b>\s*)?\(pages?\s+(\d+)/g)) {
      const said = `${m[1]} ${m[2] ?? ''}`.trim()
      const page = Number(m[3])
      const onPage = all.filter((e) => e.source.type === 'book' && e.source.page === page)
      const exact = onPage.filter((e) => stem(e.name.en) === stem(said) || stem(e.name.en).startsWith(stem(said)) || stem(said).startsWith(stem(e.name.en)))
      const near = exact.length ? exact : onPage.filter((e) => [...words(said)].some((w) => words(e.name.en).has(w)))
      if (near.length === 1 || exact.length) near.forEach((e) => links.add(e.id))
    }
  }
  place.links = [...links]
}
