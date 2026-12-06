// Converts the GM's agenda, basic GM moves and principles (Book I, "Running the Game", pp. 167–206).
// Only the basic version is kept (decided 2026-12-06, CONTENT.md 5): the agenda's goals, and for each
// GM move and principle the start of its explanation (see `summary`), without the examples.
//   - Agenda: H2 "Your agenda", its first paragraph and the bullets.
//   - GM moves: the list under H2 "Your GM moves" ("• Announce trouble (future or offscreen)") gives
//     names and order; the explanation comes from the H3 of the same name under "Examples of GM moves"
//     (some names are split over two H3s: "Announce trouble" + "(future or offscreen)").
//   - Principles: the bullets under H2 "Your principles"; the explanation from the H3 of the same name.
import type { Block, Entry } from '../../src/core/model'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug } from './inline'
import { parseSource, type Marker } from './markers'

export type GmResult = { entries: Entry[]; flags: Flag[] }

const html = (m: Marker) => cleanInline(m.args[0] ?? '')
/** A first paragraph shorter than this is followed by the next one ("This is one of your most versatile moves."). */
const shortParagraph = 80

/**
 * The start of an explanation: the first paragraph, joined with the next ones while it is broken off
 * (ends with ":" or the next starts in lower case, a page break in the source) or very short.
 */
export function summary(items: SectionItem[]): SectionItem[] {
  const out: SectionItem[] = []
  for (const item of items) {
    const last = out[out.length - 1]
    // A paragraph that leads into a list ("'Resources' here can be..."): the list comes with it.
    if (item.kind === 'list') {
      if (last && (last.kind === 'list' || /(:|\.\.\.|…)$/.test(plainText(last.html)))) {
        out.push(item)
        continue
      }
      if (last) break
      continue
    }
    if (last === undefined) out.push({ ...item })
    else if (last.kind === 'list') break
    else if (/:$/.test(plainText(last.html)) || /^[a-z]/.test(plainText(item.html))) last.html = `${last.html} ${item.html}`
    else if (out.length === 1 && plainText(last.html).length < shortParagraph) out.push({ ...item })
    else break
  }
  return out
}

export type SectionItem = { kind: 'paragraph' | 'list'; html: string }

type Section = { name: string; level: string; at: Marker; paragraphs: string[]; items: SectionItem[]; bullets: string[] }

/**
 * Each heading's paragraphs up to the first example (HR) or the next heading. Two H3s in a row,
 * the second in brackets, are one name. Also: where each section starts (page) and helpers.
 */
function readGmSections(text: string) {
  const { markers } = parseSource(text)
  let page: number | undefined
  const pageAt = new Map<Marker, number | undefined>()
  for (const m of markers) {
    if (m.tag === 'PAGE') page = Number(m.args[0]) || undefined
    pageAt.set(m, page)
  }

  const sections: Section[] = []
  let examples = false
  for (let i = 0; i < markers.length; i++) {
    const m = markers[i]
    const current = sections[sections.length - 1]
    if (m.tag === 'H2' || m.tag === 'H3') {
      const name = plainText(m.args[m.args.length - 1] ?? '')
      if (m.tag === 'H3' && current?.level === 'H3' && /^\(/.test(name) && current.paragraphs.length === 0) {
        current.name = `${current.name} ${name}`
        continue
      }
      sections.push({ name, level: m.tag, at: m, paragraphs: [], items: [], bullets: [] })
      examples = false
    } else if (m.tag === 'HR') examples = true
    else if (current && !examples && m.tag === 'P') current.paragraphs.push(html(m)), current.items.push({ kind: 'paragraph', html: html(m) })
    // "E" lines: a list inside a paragraph ("concrete and specific (their shield, …);").
    else if (current && !examples && m.tag === 'E') current.items.push({ kind: 'list', html: html(m) })
    else if (current && !examples && m.tag === 'B') current.bullets.push(html(m))
  }
  /** The first section of that name (and level), from the given section on. */
  const section = (name: string, level?: string, after?: Section) => sections.slice(after ? sections.indexOf(after) : 0).find((s) => slug(s.name) === slug(name) && (!level || s.level === level))
  const source = (s: Section) => ({ type: 'book' as const, book: 'I' as const, page: pageAt.get(s.at) })
  return { sections, section, source }
}

const summaryBlocks = (items: SectionItem[]): Block[] => summary(items).map((item, n) => ({ id: n ? `text-${n + 1}` : 'text', type: 'text', style: item.kind === 'list' ? 'bullet' : 'paragraph', text: english(item.html) }))

/**
 * A list of GM moves (Book I): the "• name" lines under a heading give names and order; the
 * explanation comes from the H3 of the same name after it, and only its start is kept (`summary`).
 * Used for the basic GM moves, the exploration moves (p. 317) and the homefront moves (p. 502).
 */
function gmMoveList(read: ReturnType<typeof readGmSections>, flags: FlagList, list: { heading: string; tag: string; idPrefix: string; expected: number }): Entry[] {
  const { section, source } = read
  const heading = section(list.heading, 'H2')
  const names = (heading?.paragraphs ?? []).filter((p) => /^•/.test(p)).map((p) => plainText(p.replace(/^•s*/, '')))
  if (names.length !== list.expected) flags.add(`expected ${list.expected} moves under "${list.heading}", found ${names.length}`, heading?.at.line)
  const entries: Entry[] = []
  for (const name of names) {
    const id = `${list.idPrefix}/${slug(name)}`
    const explained = section(name, 'H3', heading)
    if (!explained || explained.paragraphs.length === 0) {
      flags.add(`no explanation found for the GM move "${name}"`, heading?.at.line, id)
      continue
    }
    entries.push({ id, kind: 'move', source: source(explained), name: english(name), tags: [list.tag], links: [], blocks: summaryBlocks(explained.items) })
  }
  return entries
}

/** The exploration moves (expeditions chapter) or the homefront moves (homefront chapter). */
export function convertGmMoves(text: string, file: string, list: { heading: string; tag: string; idPrefix: string; expected: number }): GmResult {
  const flags = new FlagList(file)
  return { entries: gmMoveList(readGmSections(text), flags, list), flags: flags.flags }
}

export function convertGm(text: string, file: string): GmResult {
  const flags = new FlagList(file)
  const read = readGmSections(text)
  const { section, source } = read
  const entries: Entry[] = []
  const paragraphs = (texts: string[], prefix = 'text'): Block[] => texts.map((t, n) => ({ id: n ? `${prefix}-${n + 1}` : prefix, type: 'text', style: 'paragraph', text: english(t) }))

  // The agenda.
  const agenda = section('Your agenda', 'H2')
  if (!agenda || agenda.bullets.length !== 3) flags.add('the agenda should have 3 goals', agenda?.at.line)
  if (agenda) {
    entries.push({
      id: 'principle/agenda', kind: 'principle', source: source(agenda), name: english('Your agenda'), tags: ['gm-agenda'], links: [],
      blocks: [...paragraphs(agenda.paragraphs.slice(0, 1)), ...agenda.bullets.map((b, n): Block => ({ id: `goal-${n + 1}`, type: 'text', style: 'bullet', text: english(b) }))],
    })
  }

  // The basic GM moves, in the order of the list.
  entries.push(...gmMoveList(read, flags, { heading: 'Your GM moves', tag: 'gm-move', idPrefix: 'gm-move', expected: 13 }))

  // The principles, in the order of the list.
  const principles = section('Your principles', 'H2')
  if (principles?.bullets.length !== 13) flags.add(`expected 13 principles, found ${principles?.bullets.length ?? 0}`, principles?.at.line)
  for (const bullet of principles?.bullets ?? []) {
    const name = plainText(bullet)
    const id = `principle/${slug(name)}`
    const explained = section(name, 'H3')
    if (!explained || explained.paragraphs.length === 0) {
      flags.add(`no explanation found for the principle "${name}"`, principles?.at.line, id)
      continue
    }
    entries.push({ id, kind: 'principle', source: source(explained), name: english(name), tags: ['gm-principle'], links: [], blocks: summaryBlocks(explained.items) })
  }
  return { entries, flags: flags.flags }
}
