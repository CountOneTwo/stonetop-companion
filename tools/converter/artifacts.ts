// Artifacts and treasures (2026-12-12, the user: "many places contain items that players can potentially
// get. I would like entries for those"). The Book II chapters with an "Artifacts" section (the gods,
// peoples, Lords and powers) list two kinds of things:
//   - "Various treasures": one line each, "A bezoar (swallow to cure any poison, Value 1)", the load as ◇;
//   - named artifacts under their own heading: a tag line ("◇, <i>magical</i>, Value 4"), then the text.
// Each that can be carried becomes an item entry (tag `treasure` or `artifact`); a named artifact that
// can't be carried (an urn, a pool, a menhir: `immobile`, or no tag line at all) becomes an entry too,
// without the item box, so it can be read, linked and pinned but not carried. Treasures that can't be
// carried stay text in the chapter only (decided 2026-12-12). The minor and major arcana these sections
// name are entries already (linked by places.ts linkMentions).
// Read from the converted chapter (so the German comes along) with the source's H3 headings, which the
// chapter keeps only as plain paragraphs, telling where one artifact ends and the next begins.
import type { Block, Entry, ItemBlock, LocalizedText, TextBlock } from '../../src/core/model'
import type { Flag } from './flags'
import { slug } from './inline'
import { notTreasures, treasureCommasInName } from './corrections'

const notArtifacts = new Set(['Various treasures', 'Minor arcana', 'Major arcana', 'Artifacts of others'])
const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const same = (a: string, b: string) => plain(a).replace(/[“”]/g, '"').replace(/[‘’]/g, "'") === plain(b).replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
/** Takes the ◇ out: "A ◇◇ maul" → "A maul", ", , magical" → ", magical". */
const withoutLoad = (html: string) =>
  html
    .replace(/◇/g, '')
    .replace(/\(\s*,\s*/g, '(')
    .replace(/^\s*,\s*/, '')
    .replace(/\s+,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .replace(/\(\s+/g, '(')
    .trim()
/** "◇◇◇ uses", "◇ hours": the book's ○ to tick (convert.ts usesCircles), not load. */
const circles = (html: string) => html.replace(/◇+(?=\s*(uses|Anwendungen|hours|Stunden)\b)/g, (m) => '○'.repeat(m.length))
const loadOf = (html: string) => (circles(html).match(/◇/g) ?? []).length
/** "(page 307)": a Book II page the app doesn't point to here. */
const withoutPages = (html: string) => html.replace(/\s*\((page|Seite) \d+\)/g, '')
const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

/** The source's artifact headings in a chapter's Artifacts section, with the page each is printed on. */
export function artifactHeadings(source: string): { title: string; page?: number }[] {
  const lines = source.split(/\r?\n/)
  const out: { title: string; line: number }[] = []
  let inside = false
  lines.forEach((line, index) => {
    if (line.startsWith('H2\t')) inside = line.slice(3).trim() === 'Artifacts'
    else if (inside && line.startsWith('H3\t')) out.push({ title: line.slice(3).trim(), line: index })
  })
  // The page number stands at the foot of the page: the first PAGE line after the heading.
  return out.map(({ title, line }) => {
    const after = lines.slice(line).find((l) => l.startsWith('PAGE\t'))
    return { title, ...(after ? { page: Number(after.slice(5)) } : {}) }
  })
}

const separators = /\s\(|[,;:]\s/g
/** How the name ends: at the first bracket, semicolon, colon or comma, past `commas` commas. */
function nameEnd(text: string, commas: number): number {
  let skip = commas
  for (const m of text.matchAll(separators)) {
    if (m[0].startsWith(',') && skip > 0) {
      skip--
      continue
    }
    return m.index
  }
  return text.length
}
/** The plain text a name is cut from. */
const flatOf = (html: string) => plain(withoutLoad(withoutPages(circles(html))))
/**
 * Where the German name ends: at the German separator about as far into the line as the English name's
 * end ("A clue as to what keeps a ghost from moving on (…)" ↔ "Ein Hinweis darauf, was …, (…)").
 */
export function germanNameEnd(en: string, de: string, commas: number): number {
  const enFlat = flatOf(en)
  const deFlat = flatOf(de)
  const share = nameEnd(enFlat, commas) / Math.max(1, enFlat.length)
  const candidates = [...[...deFlat.matchAll(separators)].map((m) => m.index), deFlat.length]
  return candidates.reduce((best, at) => (Math.abs(at / deFlat.length - share) < Math.abs(best / deFlat.length - share) ? at : best))
}
/** How many commas a line's name runs past (corrections.ts), by the English line. */
export const commasIn = (en: string) => Object.entries(treasureCommasInName).find(([start]) => flatOf(en).startsWith(start))?.[1] ?? 0
/**
 * A treasure line's name (up to the first bracket, comma, semicolon or colon: "A pouch of pink salt") and
 * what follows it; a bracket alone loses its brackets ("swallow to cure any poison, Value 1"). `end`: where
 * the name ends in the plain text, if not where nameEnd puts it.
 */
export function treasureParts(html: string, commas = 0, end?: number): { name: string; details: string } {
  const text = withoutLoad(withoutPages(circles(html)))
  const flat = plain(text)
  const cut = end ?? nameEnd(flat, commas)
  // The rest, with its markup: drop as many plain characters as the name has, wherever the tags fall,
  // and the closing tags right after it.
  let seen = 0
  let i = 0
  while (i < text.length && seen < cut) {
    if (text[i] === '<') i = text.indexOf('>', i) + 1
    else {
      if (!(/\s/.test(text[i]) && /\s/.test(text[i - 1] ?? ''))) seen++
      i++
    }
  }
  while (text.startsWith('</', i)) i = text.indexOf('>', i) + 1
  const rest = text.slice(i).replace(/^[\s,;:]+/, '').trim()
  const details = /^\([^()]*(\([^()]*\)[^()]*)*\)$/.test(rest) ? rest.slice(1, -1).trim() : rest
  return { name: upperFirst(flat.slice(0, cut).trim()), details }
}

/**
 * A tag line whose last tag ran into the text ("◇◇, <i>magical</i>, Blood A woolen flag…"): the tags, and
 * the text that belongs below them. The glued tag is a track's word ("Blood", "hours", "1d4+1 uses").
 */
export function splitTagLine(html: string): { tags: string; text?: string } {
  const parts = html.split(/,\s*/)
  for (let i = 0; i < parts.length; i++) {
    const glued = /^((?:[\d+dW~○◇]+\s+)?[^\s<]+)\s+(\p{Lu}.*)$/u.exec(parts[i])
    if (!glued || plain(parts[i]).split(' ').length < 3) continue
    return { tags: [...parts.slice(0, i), glued[1].replace(/\.$/, '')].join(', '), text: [glued[2], ...parts.slice(i + 1)].join(', ') }
  }
  return { tags: html }
}

const isTagLine = (block: Block | undefined): block is TextBlock =>
  block?.type === 'text' && block.style === 'paragraph' && /^\s*(◇|<i>|Value\b|\d+ uses)/.test(block.text.en) && plain(splitTagLine(block.text.en).tags).length < 140

function both(en: string, de: string | undefined, make: (s: string) => string): LocalizedText {
  return { en: make(en), ...(de ? { de: make(de) } : {}) }
}

/** Uses to tick: "3 uses", "○○○ uses" (a number that rolls, "2d4 uses", stays text). */
function usesTrack(details: string): Block[] {
  const fixed = /(?:^|[\s(,])(\d+|○+)\s+uses\b/.exec(plain(details))
  if (!fixed) return []
  const count = /^\d+$/.test(fixed[1]) ? Number(fixed[1]) : fixed[1].length
  return [{ id: 'uses', type: 'track', label: { en: 'Uses', de: 'Anwendungen' }, style: 'boxes', maximum: count }]
}

/** One line's treasures in both languages, cut at the ◇ that starts a new one in English. */
export function splitTreasures(en: string, de?: string): { en: string[]; de: string[] } {
  const enParts = en.split(/(◇+)/)
  const deParts = de?.split(/(◇+)/) ?? []
  // Odd indexes are the ◇ groups; a group starts a treasure when a capital follows it and something stands before it.
  const starts = enParts.map((_part, i) => i % 2 === 1 && plain(enParts.slice(0, i).join('')).length > 0 && /^\s*\p{Lu}/u.test(enParts[i + 1] ?? ''))
  const cut = (parts: string[]) => {
    const out: string[] = ['']
    parts.forEach((part, i) => {
      if (starts[i]) out.push('')
      out[out.length - 1] += part
    })
    return out.map((p) => p.trim())
  }
  const deFits = deParts.length === enParts.length
  return { en: cut(enParts), de: de && deFits ? cut(deParts) : [] }
}

export type Chapter = { name: string; file: string; source: string; entry: Entry }

/** The artifact and treasure entries of every chapter, linked both ways with their chapter. */
export function artifactEntries(chapters: Chapter[]): { entries: Entry[]; flags: Flag[] } {
  const entries: Entry[] = []
  const flags: Flag[] = []
  const ids = new Set<string>()
  const uniqueId = (chapter: string, name: string) => {
    const base = `item/${chapter}/${slug(name) || 'item'}`
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    return id
  }
  for (const chapter of chapters) {
    const headings = artifactHeadings(chapter.source)
    if (!headings.length) continue
    const blocks = chapter.entry.blocks
    const start = blocks.findIndex((b) => b.type === 'text' && b.style === 'heading' && b.text.en === 'Artifacts')
    if (start < 0) {
      flags.push({ file: chapter.file, entryId: chapter.entry.id, message: 'artifacts: the source has an Artifacts section, the chapter no heading for it' })
      continue
    }
    const end = blocks.findIndex((b, i) => i > start && b.type === 'text' && b.style === 'heading')
    const section = blocks.slice(start + 1, end < 0 ? undefined : end)
    // Cut the section at the paragraphs that were the source's headings.
    const parts: { heading: (typeof headings)[number]; blocks: Block[] }[] = []
    let next = 0
    for (const block of section) {
      const heading = headings[next]
      if (heading && block.type === 'text' && same(block.text.en, heading.title)) {
        parts.push({ heading, blocks: [] })
        next++
      } else parts[parts.length - 1]?.blocks.push(block)
    }
    if (next !== headings.length) flags.push({ file: chapter.file, entryId: chapter.entry.id, message: `artifacts: found ${next} of ${headings.length} headings (${headings.slice(next).map((h) => h.title).join(', ')})` })
    const page = (heading: { page?: number }) => ({ type: 'book' as const, book: 'II' as const, ...(heading.page ? { page: heading.page } : {}) })
    const made: Entry[] = []

    for (const part of parts) {
      const title = part.heading.title
      if (title === 'Various treasures') {
        for (const line of part.blocks) {
          if (line.type !== 'text' || line.style !== 'bullet') continue
          // Two treasures printed on one line ("… Value 1 to a collector) ◇◇ Big wooden bowl …").
          // Two treasures printed on one line ("… undead ◇◇ Fine funerary goods …"): in English a ◇ before a capital
          // starts the next; the German is cut at the same ◇ (its nouns all start with a capital).
          const { en, de } = splitTreasures(line.text.en, line.text.de)
          if (line.text.de && !de.length) flags.push({ file: chapter.file, entryId: chapter.entry.id, message: `treasure: English and German ◇ don't match: ${plain(line.text.en)}` })
          en.forEach((piece, index) => {
            const dePiece = de.length === en.length ? de[index] : undefined
            if (/\bimmobile\b/.test(piece) || notTreasures.some((start) => plain(withoutLoad(piece)).startsWith(start))) return
            const commas = commasIn(piece)
            const enParts = treasureParts(piece, commas)
            const deParts = dePiece ? treasureParts(dePiece, 0, germanNameEnd(piece, dePiece, commas)) : undefined
            const name: LocalizedText = { en: enParts.name, ...(deParts ? { de: deParts.name } : {}) }
            const details: LocalizedText = { en: enParts.details, ...(deParts ? { de: deParts.details } : {}) }
            const item: ItemBlock = { id: 'item', type: 'item', load: loadOf(piece), ...(details.en ? { details } : {}) }
            made.push({ id: uniqueId(chapter.name, name.en), kind: 'item', source: page(part.heading), name, tags: ['treasure', `found/${chapter.name}`], blocks: [item, ...usesTrack(details.en)], links: [chapter.entry.id] })
          })
        }
        continue
      }
      if (notArtifacts.has(title)) continue
      // A named artifact: its name is the chapter's paragraph (with the German), then the tag line.
      const named = section.find((b): b is TextBlock => b.type === 'text' && same(b.text.en, title))!
      const name = both(named.text.en, named.text.de, (s) => upperFirst(plain(s)))
      const [first, ...rest] = part.blocks
      const tagLine = isTagLine(first) ? first : undefined
      const body = tagLine ? rest : part.blocks
      const split = tagLine ? { en: splitTagLine(tagLine.text.en), de: tagLine.text.de ? splitTagLine(tagLine.text.de) : undefined } : undefined
      if (split && !!split.en.text !== !!split.de?.text && split.de) flags.push({ file: chapter.file, entryId: chapter.entry.id, message: `artifact ${title}: the tag line splits in one language only` })
      const immobile = !tagLine || /\bimmobile\b/.test(tagLine.text.en)
      const tags = split ? both(split.en.tags, split.de?.tags, (s) => withoutLoad(circles(s).replace(/◇\s*(each|jeweils|je)\b/, '◇'))) : undefined
      const load = tagLine ? loadOf(tagLine.text.en) : 0
      const lead: Block[] = split?.en.text ? [{ id: 'text', type: 'text', style: 'paragraph', text: { en: split.en.text, ...(split.de?.text ? { de: split.de.text } : {}) } }] : []
      let n = lead.length
      const copied = body.map((b) => ({ ...b, id: `text${++n > 1 ? `-${n}` : ''}` }) as Block)
      const item: Block[] = immobile ? [] : [{ id: 'item', type: 'item', load, ...(tags?.en ? { details: tags } : {}) }]
      made.push({
        id: uniqueId(chapter.name, name.en),
        kind: 'item',
        source: page(part.heading),
        name,
        tags: ['artifact', `found/${chapter.name}`, ...(immobile ? ['immobile'] : [])],
        blocks: [...item, ...(immobile ? [] : usesTrack(tags?.en ?? '')), ...lead, ...copied],
        links: [chapter.entry.id],
      })
    }
    chapter.entry.links = [...chapter.entry.links, ...made.map((e) => e.id).filter((id) => !chapter.entry.links.includes(id))]
    entries.push(...made)
  }
  return { entries, flags }
}
