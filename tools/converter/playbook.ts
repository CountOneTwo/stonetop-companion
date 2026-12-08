// Converts one playbook file (e.g. book1/the-heavy.txt) into entries:
// the playbook itself, plus one entry per playbook move.
import type {
  Block,
  CheckboxBlock,
  CheckboxRule,
  ChoiceBlock,
  ChoiceOption,
  Entry,
  StartingMovesBlock,
  BackgroundMoves,
  StatKey,
  StatsBlock,
  TextStyle,
  TrackBlock,
} from '../../src/core/model'
import { sectionIds, type PlaybookCorrections, type RepeatCorrection } from './corrections'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug, titleCase, trimLeadingSeparator } from './inline'
import { parseSource, type Marker } from './markers'
import { convertMoveBody, type BodyItem } from './moveBody'

/** A C/CX/C2/CX2 line with the lines that belong to it. */
type OptionUnit = {
  kind: 'option'
  tag: string
  html: string
  line: number
  page: number
  timesTakeable?: number
  followers: BodyItem[]
  /**
   * Lines that belong to this option as its own boxes: the ◇ weapons after "Weapons of war: choose up to 3",
   * or unnamed boxes after a named move (the Would-be Hero's "Potential for Greatness").
   */
  subOptions: { html: string; line: number; tag: string }[]
  /** How the sub-list started: after a line ending with ":" (any lines), or unnamed boxes after a named move. */
  subMode?: 'colon' | 'unnamed'
  /** Text that follows the sub-list but still belongs to the option (e.g. "You always have the option of …"). */
  afterSub: BodyItem[]
}
type Unit =
  | OptionUnit
  | { kind: 'item'; item: BodyItem }
  | { kind: 'write'; html: string; line: number }
  | { kind: 'step'; number: number; html: string; line: number; questions: BodyItem[] }
  | { kind: 'stats'; json: string; line: number }

type Section = { heading: string; line: number; units: Unit[] }

const itemKinds: Record<string, BodyItem['kind']> = { P: 'paragraph', B: 'bullet', Q: 'question', E: 'stat-line' }

/** How many to pick, as the text says it. */
type Pick = {
  low: number
  high: number
  /** "choose 1 on each line": several short lines, flattened by the extraction. */
  eachLine?: boolean
  /** "choose 1 per tale": a pattern to combine, kept as a simple list. */
  perTale?: boolean
  /** "answer at least 3 of the following": no upper limit. */
  atLeast?: boolean
  /** The instruction stands in brackets and can be cut out of the label. */
  inBrackets: boolean
}

/**
 * Whether a line starts a new list: it says how many to pick, and a bracketed pick ends the line
 * ("But folks are less keen to discuss… (pick 1 or 2)"). A pick in the middle of a sentence is a
 * choice inside the text ("Well Versed in (pick 1) the Fae, the Things Below, or …").
 */
function startsGroup(plain: string): boolean {
  const pick = readPick(plain)
  if (!pick) return false
  if (!pick.inBrackets) return true
  const after = plain.slice(plain.search(/\((?:pick|choose) \d/i)).replace(/^\([^)]*\)/, '').trim()
  return after === '' || after.startsWith(':')
}

/** Reads "(pick 2)", "(choose 2-3)", "(choose 1 or 2)", "(choose 1, maybe 2)", "Choose 1 on each line", "answer at least 3". */
export function readPick(plain: string): Pick | undefined {
  const bracket = /\((?:pick|choose) (\d+)(?:\s*(?:-|–| or |, maybe )\s*(\d+))?( on each line| per tale)?\)/i.exec(plain)
  if (bracket) {
    const low = Number(bracket[1])
    return {
      low,
      high: bracket[2] ? Number(bracket[2]) : low,
      eachLine: /each line/i.test(bracket[3] ?? '') || undefined,
      perTale: /per tale/i.test(bracket[3] ?? '') || undefined,
      inBrackets: true,
    }
  }
  const eachLine = /\bchoose (\d+) on each line\b/i.exec(plain)
  if (eachLine) return { low: Number(eachLine[1]), high: Number(eachLine[1]), eachLine: true, inBrackets: false }
  const atLeast = /\banswer at least (\d+)\b/i.exec(plain)
  if (atLeast) return { low: Number(atLeast[1]), high: Number(atLeast[1]), atLeast: true, inBrackets: false }
  return undefined
}

const isNamed = (html: string) => /^(◇\s*)?<b>/.test(html)

/** True if the option's text so far ends with ":", so the lines after it are its own list. */
function endsWithColon(option: OptionUnit): boolean {
  return plainText(option.followers.at(-1)?.html ?? option.html).endsWith(':')
}

/**
 * A sub-list goes on only with lines of the same form as its first line: the same indent (C2 or C)
 * and bold name or not. So the next move after "pick 1:" and three plain boxes isn't swallowed, nor
 * the Judge's Scribe's tools after the indented symbols of authority. The ◇ (load) doesn't count:
 * the Redwood Effigy has none, unlike the arcana around it.
 */
function sameForm(first: { html: string; tag: string }, next: { html: string; tag: string }): boolean {
  const form = (line: { html: string; tag: string }) => `${line.tag.endsWith('2')}/${isNamed(line.html.replace(/^◇+\s*/, ''))}`
  return form(first) === form(next)
}

/** How many to pick from an option's own list, read from the line before it. */
function readSubPick(text: string, preticked: number): { low: number; high: number } | undefined {
  const upTo = /choose up to (\d+)/i.exec(text)
  if (upTo) return { low: 0, high: Number(upTo[1]) }
  const more = /\((?:pick|choose) (\d+) more\)/i.exec(text)
  if (more) return { low: Number(more[1]) + preticked, high: Number(more[1]) + preticked }
  const range = /\b(?:choose|pick) (\d+)(?:\s*(?:-|–| or )\s*(\d+))?/i.exec(text)
  if (range) return { low: Number(range[1]), high: Number(range[2] ?? range[1]) }
  const count = /\b(?:acquired|gain|start with) (\d+)\b/i.exec(text)
  if (count) return { low: Number(count[1]), high: Number(count[1]) }
  return undefined
}

/**
 * Splits lines the extraction glued together:
 * - a bullet that runs on into the next rule ("… impersonate them When <b><i>your deception …");
 * - the spots listed in the hand corrections (splitLinesBefore).
 */
/**
 * A piece of gear printed without bold (the Marshal's weapons of war): the name up to the first
 * comma or bracket, as the other playbooks print it in bold. "Sword, iron (close, +1 damage)" →
 * "Sword" and "iron (close, +1 damage)".
 */
function splitPlainGear(html: string): { name: string; rest: string } {
  const m = /^([^,(<]+?)(?:,\s*|\s+(?=\())(.+)$/.exec(html)
  return m ? { name: plainText(m[1]), rest: m[2] } : { name: plainText(html), rest: '' }
}

/**
 * "○ low ammo, ○ all out": the extraction lost the circles or moved them to the end as ◇
 * ("low ammo, all out)◇◇", "◇ low ammo, all out)◇"). Book I pp. 115, 127, 131.
 */
function fixAmmo(html: string): string {
  return html.replace(/\s*◇?\s*low ammo, all out\)◇{1,2}/, ' ○ low ammo, ○ all out)').trim()
}

/**
 * Every special possessions list ends with "☐ ____ (discuss with GM)", a line to write your own
 * possession on. The extraction glued it to the line above or kept only "(discuss with GM)"; it
 * becomes its own write-in option, as the Ranger's came out (decided 2026-12-06).
 */
function writeInForGm(m: Marker, html: string): Marker[] | undefined {
  const gm = '(discuss with GM)'
  if (!html.endsWith(gm) || /^<b>_+<\/b>/.test(html)) return undefined
  const line: Marker = { tag: 'C', args: [`<b>___</b> ${gm}`], line: m.line }
  const head = html.slice(0, -gm.length).trim()
  return head ? [{ ...m, args: [head, ...m.args.slice(1)] }, line] : [line]
}

function splitGluedLines(markers: Marker[], splitBefore: string[], joinAfter: string[]): Marker[] {
  const result: Marker[] = []
  for (const m of markers) {
    const previous = result.at(-1)
    if (previous && joinAfter.some((text) => (previous.args[0] ?? '').endsWith(text))) {
      // A line the extraction broke in two: the next line is joined back on.
      previous.args = [fixAmmo(`${previous.args[0]} ${m.args[0] ?? ''}`), ...previous.args.slice(1)]
      continue
    }
    const html = fixAmmo(m.args[0] ?? '')
    const gm = writeInForGm(m, html)
    if (gm) {
      result.push(...gm)
      continue
    }
    let at = -1
    if (m.tag === 'B') at = html.search(/\s(When|If) <b><i>/) + 1 || -1
    for (const text of splitBefore) {
      const found = html.indexOf(text)
      if (found > 0) at = found
    }
    if (at > 0) {
      result.push({ ...m, args: [html.slice(0, at).trim(), ...m.args.slice(1)] })
      result.push({ tag: 'P', args: [html.slice(at).trim()], line: m.line })
    } else result.push(html === m.args[0] ? m : { ...m, args: [html, ...m.args.slice(1)] })
  }
  return result
}

/** Groups the markers into sections (by H2 heading) and units (options, text lines, steps, …). */
function readSections(
  markers: Marker[],
  /** Sections (by id-friendly heading) whose options are moves: there a "(pick 1):" line belongs to the move. */
  moveSections: string[] = ['moves'],
): { intro: BodyItem[]; sections: Section[]; firstPage?: number } {
  const intro: BodyItem[] = []
  const sections: Section[] = []
  let page = 0
  let firstPage: number | undefined
  let pendingTakes: number | undefined
  let option: OptionUnit | undefined
  let step: Extract<Unit, { kind: 'step' }> | undefined

  for (const m of markers) {
    const section = sections.at(-1)
    const html = cleanInline(m.args[0] ?? '')
    switch (m.tag) {
      case 'PAGE':
        page = Number(m.args[0])
        firstPage ??= page
        break
      case 'H2':
        sections.push({ heading: plainText(html), line: m.line, units: [] })
        option = undefined
        step = undefined
        break
      case 'TAKES':
        pendingTakes = Number(m.args[0])
        break
      case 'C':
      case 'CX':
      case 'C2':
      case 'CX2':
        if (!section) break
        if (step) {
          step.questions.push({ kind: 'question', html, line: m.line })
        } else if (
          option &&
          isNamed(option.html) &&
          // The possessions' own write-in line ends the list, it isn't one of the weapons above it.
          !html.endsWith('(discuss with GM)') &&
          ((option.subMode === 'colon' && sameForm(option.subOptions[0], { html, tag: m.tag })) || (!option.subMode && endsWithColon(option)))
        ) {
          // "Choose 2 or 3:", "acquired 1 major arcanum:", "Weapons of war: choose up to 3 (now or later):"
          option.subMode = 'colon'
          option.subOptions.push({ html, line: m.line, tag: m.tag })
        } else if (option && isNamed(option.html) && option.subMode !== 'colon' && !isNamed(html) && !html.startsWith('◇')) {
          option.subMode = 'unnamed'
          option.subOptions.push({ html, line: m.line, tag: m.tag })
        } else {
          option = { kind: 'option', tag: m.tag, html, line: m.line, page, followers: [], subOptions: [], afterSub: [] }
          if (pendingTakes) option.timesTakeable = pendingTakes
          pendingTakes = undefined
          section.units.push(option)
        }
        break
      case 'P':
      case 'B':
      case 'Q':
      case 'E': {
        const item: BodyItem = { kind: itemKinds[m.tag], html, line: m.line }
        // A line that starts a new group ("… (pick 1 or 2)") doesn't belong to the option before,
        // and neither does text after unnamed options (lists like the history or appearance).
        const inMoves = section !== undefined && moveSections.includes(slug(section.heading))
        if ((startsGroup(plainText(html)) && !inMoves) || (option && !isNamed(option.html))) option = undefined
        if (!section) intro.push(item)
        else if (step) step.questions.push(item)
        else if (option && option.subOptions.length === 0) option.followers.push(item)
        // A move's text after its own list of boxes stays with the move (the Revenant's Strange Appetites:
        // "Pick 1:" six fares, then "When you consume your special fare, …", Book I p. 151; content audit 2026-12-08).
        else if (option && (option.subMode === 'colon' || (option.subMode === 'unnamed' && inMoves))) option.afterSub.push(item)
        else {
          option = undefined
          section.units.push({ kind: 'item', item })
        }
        break
      }
      case 'WRITE':
        section?.units.push({ kind: 'write', html, line: m.line })
        option = undefined
        break
      case 'STEP':
        step = { kind: 'step', number: Number(m.args[0]), html: cleanInline(m.args[1] ?? ''), line: m.line, questions: [] }
        section?.units.push(step)
        option = undefined
        break
      case 'STATS':
        section?.units.push({ kind: 'stats', json: m.args[0] ?? '{}', line: m.line })
        break
      case 'HR':
        // A separator ends an option's sub-list.
        if (option?.subOptions.length) option = undefined
        break
      case 'PB':
        break
      default:
        // Unknown markers are reported, never silently dropped.
        sections.at(-1)?.units.push({ kind: 'item', item: { kind: 'paragraph', html: `[${m.tag}] ${html}`, line: m.line } })
    }
  }
  return { intro, sections, firstPage }
}

/** "<b>SHERIFF</b> You keep order…" → name "Sheriff" and the rest. Without a bold name, the whole line is the name. */
function splitName(html: string): { name: string; rest: string; marks: number; marksText: string } {
  const match = /^(◇*\s*)<b>(.*?)<\/b>(.*)$/.exec(html)
  if (!match) return { name: plainText(html), rest: '', marks: 0, marksText: '' }
  let rest = match[3]
  // Own marks after the name: "◇◇◇◇◇", or "◇◇ | ◇".
  const marksText = /^\s*([◇|\s]*◇)/.exec(rest)?.[1].trim() ?? ''
  const marks = (marksText.match(/◇/g) ?? []).length
  if (marks > 0) rest = rest.replace(/^\s*[◇|\s]*◇/, '')
  const raw = plainText(match[2])
  let name = raw === raw.toUpperCase() ? titleCase(raw) : raw
  // "<b>The Steplands</b> (Hillfolk): …" → the bracket belongs to the name.
  const bracket = /^\s*(\([^)]*\))\s*:\s*(.*)$/.exec(rest)
  if (bracket && !readSubPick(bracket[1], 0)) {
    name = `${name} ${plainText(bracket[1])}`
    rest = bracket[2]
  }
  return { name, rest: trimLeadingSeparator(rest), marks, marksText }
}

/** A gear line like "<b>Mace</b> or <b>flail</b>, iron (<i>close</i>, …)": the name is everything before the first comma or bracket. */
function splitGearName(html: string): { name: string; rest: string } {
  const at = html.search(/,|\(/)
  if (at < 0) return { name: plainText(html), rest: '' }
  return { name: plainText(html.slice(0, at)), rest: trimLeadingSeparator(cleanInline(html.slice(at))) }
}

/** "Background (Choose 1)" → label "Background", pick 1. */
function readHeading(heading: string): { label: string; pick?: number } {
  // Also "Background Choose 1." and "Special possessions (Pick 2, in addition to your sacred pouch)".
  const match = /^(.*?)\s*\(?(?:choose|pick) (\d+)(?:,[^)]*)?\)?\.?$/i.exec(heading)
  return match ? { label: match[1], pick: Number(match[2]) } : { label: heading }
}

const textStyles: Record<BodyItem['kind'], TextStyle> = {
  paragraph: 'paragraph',
  bullet: 'bullet',
  question: 'question',
  'stat-line': 'bullet',
}

export type PlaybookResult = { entries: Entry[]; flags: Flag[] }

export function convertPlaybook(
  text: string,
  file: string,
  corrections: PlaybookCorrections = {},
  /** Move ids of the other playbooks by name, for requirements that name another playbook's move. */
  otherMoves: Map<string, string> = new Map(),
  /** An insert works like a playbook: choices, text and moves (convertInsert). */
  kind: 'playbook' | 'insert' = 'playbook',
): PlaybookResult {
  const source = parseSource(text)
  const flags = new FlagList(file)
  const playbookSlug = slug(source.title)
  const playbookId = `${kind}/${playbookSlug}`
  // Sections whose options are moves: an insert's consequences and its own list (Invocations) too.
  const moveSections = kind === 'insert' ? ['moves', 'consequences', playbookSlug] : ['moves']
  const { intro, sections, firstPage } = readSections(splitGluedLines(source.markers, corrections.splitLinesBefore ?? [], corrections.joinLinesEndingWith ?? []), moveSections)

  const blocks: Block[] = []
  let startingText: { block: Block; line: number } | undefined
  const usedIds = new Set<string>()
  let textCount = 0
  /** Block ids must be unique within the entry. */
  const uniqueId = (wanted: string): string => {
    let id = wanted
    for (let n = 2; usedIds.has(id); n++) id = `${wanted}-${n}`
    usedIds.add(id)
    return id
  }
  const textBlock = (item: BodyItem): Block => ({
    id: uniqueId(`text-${++textCount}`),
    type: 'text',
    style: textStyles[item.kind],
    text: english(item.html),
  })
  /** Unnamed boxes that belong to an option or move, e.g. "Increase your max HP by 4 (at level ___)". */
  const boxes = (subOptions: OptionUnit['subOptions'], prefix: string): CheckboxBlock[] =>
    subOptions.map((sub, index) => ({ id: uniqueId(`${prefix}box-${index + 1}`), type: 'checkbox', label: english(sub.html) }))

  for (const item of intro) blocks.push(textBlock(item))

  const moveEntries: Entry[] = []
  /** Requirements are resolved once all moves are known. */
  const pendingRequirements: { entry: Entry; checkbox: CheckboxBlock; text: string; line: number }[] = []

  /** "○ low ammo, ○ all out" printed in a weapon's tags: a row to tick off, after the text (decided 2026-12-06). */
  const ammoTrack = (html: string, id: string): TrackBlock | undefined => {
    const circles = (html.match(/○/g) ?? []).length
    if (circles === 0 || !/all out/.test(html)) return undefined
    const block: TrackBlock = { id: uniqueId(`${id}/ammo`), type: 'track', label: english('Ammo'), style: 'boxes', maximum: circles }
    usedIds.add(block.id)
    return block
  }

  /** An option of a choice: its label and the blocks that come with it. */
  const convertOption =(unit: OptionUnit, choiceId: string, takenIds: Set<string>): ChoiceOption => {
    // ◇ in front of a possession is its load ("◇ Composite bow", "◇◇ A shield, bearing ___'s crest").
    const load = /^◇+/.exec(unit.html)?.[0].length ?? 0
    const { name, rest } = splitName(unit.html.replace(/^◇+\s*/, ''))
    let optionId = slug(name)
    for (let n = 2; takenIds.has(optionId); n++) optionId = `${slug(name)}-${n}`
    takenIds.add(optionId)
    const prefix = `${choiceId}/${optionId}/`
    const items: BodyItem[] = [...(rest ? [{ kind: 'paragraph' as const, html: rest, line: unit.line }] : []), ...unit.followers]
    const option: ChoiceOption = { id: optionId, label: english(name) }
    if (load > 0) option.load = load
    // Printed ticked: the Ranger's composite bow, "in addition to" the 2 picked.
    if (unit.tag.startsWith('CX')) option.startsChecked = true
    const details: Block[] = convertMoveBody(items, prefix)
    details.forEach((block) => usedIds.add(block.id))
    const ammo = ammoTrack(items.map((item) => item.html).join(' '), `${choiceId}/${optionId}`)
    if (ammo) details.push(ammo)

    const preticked = unit.subOptions.filter((sub) => sub.tag.startsWith('CX')).length
    const nested = unit.subMode === 'colon' ? readSubPick(plainText(items.at(-1)?.html ?? unit.html), preticked) : undefined
    if (nested && unit.subOptions.length > 0) {
      const subIds = new Set<string>()
      const subChoice: ChoiceBlock = {
        id: uniqueId(`${choiceId}/${optionId}`),
        type: 'choice',
        label: english(name),
        pick: nested.high,
        options: unit.subOptions.map((sub) => {
          const bare = sub.html.replace(/^◇+\s*/, '')
          const load = (/^◇+/.exec(sub.html)?.[0].length ?? 0)
          const parts = isNamed(bare) ? splitGearName(bare) : load > 0 ? splitPlainGear(bare) : { name: plainText(bare), rest: '' }
          let id = slug(parts.name)
          for (let n = 2; subIds.has(id); n++) id = `${slug(parts.name)}-${n}`
          subIds.add(id)
          const subOption: ChoiceOption = { id, label: english(parts.name) }
          if (sub.tag.startsWith('CX')) subOption.startsChecked = true
          if (load > 0) subOption.load = load
          if (parts.rest) {
            subOption.details = [{ id: uniqueId(`${choiceId}/${optionId}/${id}/text`), type: 'text', style: 'paragraph', text: english(parts.rest) }]
            const ammo = ammoTrack(parts.rest, `${choiceId}/${optionId}/${id}`)
            if (ammo) subOption.details.push(ammo)
          }
          return subOption
        }),
      }
      if (nested.low !== nested.high) subChoice.minimumPick = nested.low
      details.push(subChoice)
    } else if (unit.subOptions.length > 0) {
      if (unit.subMode === 'colon') flags.add(`"${name}" has its own list but no "pick N"; kept as boxes.`, unit.line, playbookId)
      details.push(...boxes(unit.subOptions, prefix))
    }
    if (unit.afterSub.length > 0) {
      const after = convertMoveBody(unit.afterSub, `${prefix}after/`)
      after.forEach((block) => usedIds.add(block.id))
      details.push(...after)
    }

    const last = items.at(-1)
    if (last && plainText(last.html).endsWith(':') && unit.subOptions.length === 0) {
      // "… and describe here the time you were struck by lightning:" with nothing after it: a line to write on.
      details.push({ id: uniqueId(`${prefix}write`), type: 'fill-in', label: english(name), multiline: true })
    }
    if (details.length > 0) option.details = details
    return option
  }

  for (const section of sections) {
    const sectionSlug = slug(section.heading)
    const { label, pick: headingPick } = readHeading(section.heading)
    const baseId = sectionIds[slug(label)] ?? slug(label)
    blocks.push({ id: uniqueId(`heading/${baseId}`), type: 'text', style: 'heading', text: english(section.heading) })

    // ---- Moves: each option becomes its own entry ----
    if (moveSections.includes(sectionSlug)) {
      const firstMove = moveEntries.length
      for (const unit of section.units) {
        if (unit.kind === 'item') {
          const text = textBlock(unit.item)
          blocks.push(text)
          // "You start with …": read once all moves are known.
          if (!startingText && /^You start with/.test(plainText(unit.item.html))) startingText = { block: text, line: unit.item.line }
        } else if (unit.kind !== 'option') {
          flags.add(`Unexpected ${unit.kind} in the moves section.`, unit.line, playbookId)
        }
      }
      for (const unit of section.units) {
        if (unit.kind !== 'option') continue
        const split = splitName(unit.html)
        // A "*" after the name marks the Would-be Hero's moves that cross off "Would-be".
        const asterisk = split.name.endsWith('*')
        const name = split.name.replace(/\*$/, '')
        const id = `move/${playbookSlug}/${slug(name)}`
        const items: BodyItem[] = [...(split.rest ? [{ kind: 'paragraph' as const, html: split.rest, line: unit.line }] : []), ...unit.followers]

        // "(Requires …)" stands on its own line or in front of the text.
        let requirement: { text: string; line: number } | undefined
        if (items[0]) {
          const match = /^\(Requires ([^)]*)\)\s*(.*)$/.exec(items[0].html)
          if (match) {
            requirement = { text: match[1], line: items[0].line }
            if (match[2]) items[0] = { ...items[0], html: match[2] }
            else items.shift()
          }
        }

        const checkbox: CheckboxBlock = { id: 'taken', type: 'checkbox', label: english(name) }
        if (unit.tag.startsWith('CX')) checkbox.startsChecked = true
        if (unit.timesTakeable) checkbox.timesTakeable = unit.timesTakeable
        usedIds.clear()
        const moveBlocks: Block[] = [checkbox]
        if (requirement) {
          moveBlocks.push({ id: 'requirement', type: 'text', style: 'requirement', text: english(`(Requires ${requirement.text})`) })
        }
        moveBlocks.push(...convertMoveBody(items))
        moveBlocks.push(...boxes(unit.subOptions, ''))
        if (unit.afterSub.length > 0) moveBlocks.push(...convertMoveBody(unit.afterSub, 'after/'))
        if (split.marks > 0) {
          // "◇◇ | ◇" is printed as separate rows of boxes (e.g. Up With People: yours and the other person's).
          const rows = split.marksText.split('|').map((row) => (row.match(/◇/g) ?? []).length).filter((n) => n > 0)
          if (rows.length > 1) {
            rows.forEach((maximum, index) => moveBlocks.push({ id: `marks-${index + 1}`, type: 'track', label: english(name), style: 'boxes', maximum }))
          } else {
            moveBlocks.push({ id: 'marks', type: 'track', label: english(name), style: 'boxes', maximum: split.marks })
          }
        }

        const entry: Entry = {
          id,
          kind: 'move',
          source: { type: 'book', book: 'I', page: unit.page || undefined },
          name: english(name),
          tags: [kind === 'insert' ? 'insert-move' : 'playbook-move', playbookSlug, ...(asterisk ? ['asterisk'] : [])],
          blocks: moveBlocks,
          links: [playbookId],
        }
        moveEntries.push(entry)
        if (requirement) pendingRequirements.push({ entry, checkbox, text: requirement.text, line: requirement.line })
      }
      // Move blocks were numbered on their own; restore the playbook's ids.
      usedIds.clear()
      allBlockIds(blocks).forEach((id) => usedIds.add(id))
      blocks.push({ id: uniqueId('moves'), type: 'entry-list', label: english(kind === 'insert' ? label : 'Moves'), entryIds: moveEntries.slice(firstMove).map((e) => e.id) })
      continue
    }

    // ---- Everything else: choices, text, steps, fill-ins, stats ----
    type OpenChoice = ChoiceBlock & { taken: Set<string>; eachLine?: boolean; atLeast?: boolean; units: OptionUnit[] }
    let choice: OpenChoice | undefined
    let groupCount = 0
    const groupTotal = section.units.filter((u) => u.kind === 'item' && readPick(plainText(u.item.html))).length
    const preamblePick = (): number | undefined => {
      for (const unit of section.units) {
        if (unit.kind === 'item') {
          const plain = plainText(unit.item.html)
          const match = /\b(?:pick|choose) (\d+)\b/i.exec(plain)
          if (match) return Number(match[1])
          // "Lose the Instinct from your playbook, and replace it with one of these (your choice)".
          if (/\bone of these\b/i.test(plain)) return 1
        }
      }
      return undefined
    }
    const closeChoice = () => {
      if (!choice) return
      const { taken: _taken, eachLine, atLeast, units, ...block } = choice
      choice = undefined
      if (atLeast) block.pick = block.options.length
      const groups = eachLine ? corrections.optionGroups?.[sectionSlug] : undefined
      if (eachLine && !groups) {
        flags.add(`"${block.label.en}" says "on each line" but the line breaks are lost; no hand correction yet, kept as one list.`, section.line, playbookId)
      }
      if (groups) {
        const total = groups.reduce((a, b) => a + b, 0)
        if (total !== units.length) flags.add(`Hand correction expects ${total} options in "${block.label.en}", the source has ${units.length}.`, section.line, playbookId)
        if (!corrections.optionGroupsChecked?.includes(sectionSlug)) flags.add(`"${block.label.en}": lines grouped by meaning as ${groups.join(' / ')} options (the source lost the line breaks); check against the book.`, section.line, playbookId)
        let start = 0
        groups.forEach((size, index) => {
          const id = uniqueId(`${block.id}-${index + 1}`)
          const taken = new Set<string>()
          blocks.push({ ...block, id, options: units.slice(start, start + size).map((unit) => convertOption(unit, id, taken)) })
          start += size
        })
        return
      }
      // Options printed ticked come "in addition to" the ones to pick ("Pick 2, in addition to your
      // composite bow"): the count covers them too, so picking 2 more fills the choice.
      const preticked = block.options.filter((o) => o.startsChecked).length
      if (preticked) {
        block.pick += preticked
        if (block.minimumPick !== undefined) block.minimumPick += preticked
      }
      blocks.push(block)
    }
    const openChoice = (choiceLabel: string, pick: Pick | { low: number; high: number }) => {
      closeChoice()
      groupCount++
      const wanted = groupCount === 1 && groupTotal <= 1 ? baseId : `${baseId}-${groupCount}`
      choice = { id: uniqueId(wanted), type: 'choice', label: english(choiceLabel), pick: pick.high, options: [], taken: new Set(), units: [] }
      if (pick.low !== pick.high || ('atLeast' in pick && pick.atLeast)) choice.minimumPick = pick.low
      if ('eachLine' in pick && pick.eachLine) choice.eachLine = true
      if ('atLeast' in pick && pick.atLeast) choice.atLeast = true
    }

    for (const unit of section.units) {
      switch (unit.kind) {
        case 'item': {
          const plain = plainText(unit.item.html)
          const pick = readPick(plain)
          if (pick?.inBrackets) {
            // A new group, e.g. "But folks are less keen to discuss… (pick 1 or 2)".
            let groupLabel = unit.item.html.replace(/\s*\((?:pick|choose) [^)]*\)\s*/i, ' ').trim()
            if (!groupLabel) {
              // The pick stands on its own line: the line before is the group's label.
              closeChoice()
              const previous = blocks.at(-1)
              if (previous?.type === 'text' && previous.style === 'paragraph') {
                blocks.pop()
                groupLabel = previous.text.en
              } else groupLabel = label
            }
            if (pick.perTale && !corrections.repeats?.length) flags.add(`"${plainText(groupLabel)}" (choose … per tale) is a pattern to combine; kept as a simple list.`, unit.item.line, playbookId)
            openChoice(groupLabel, pick)
          } else if (pick) {
            // "Choose 1 on each line, or make something up:" / "Answer at least 3 of the following questions": the text stays.
            closeChoice()
            blocks.push(textBlock(unit.item))
            openChoice(label, pick)
          } else {
            closeChoice()
            blocks.push(textBlock(unit.item))
          }
          break
        }
        case 'option': {
          if (!choice) {
            const pick = headingPick ?? preamblePick()
            if (pick === undefined) flags.add(`No "pick N" found for "${label}"; assumed pick 1.`, unit.line, playbookId)
            openChoice(label, { low: pick ?? 1, high: pick ?? 1 })
          }
          const open = choice!
          open.units.push(unit)
          if (!open.eachLine || !corrections.optionGroups?.[sectionSlug]) open.options.push(convertOption(unit, open.id, open.taken))
          else open.options.push({ id: '', label: english('') }) // converted when the lines are split
          break
        }
        case 'write':
          closeChoice()
          blocks.push({ id: uniqueId(/called/i.test(unit.html) ? 'name' : slug(unit.html)), type: 'fill-in', label: english(unit.html) })
          break
        case 'step':
          closeChoice()
          blocks.push({ id: uniqueId(`step-${unit.number}`), type: 'text', style: 'step', number: unit.number, text: english(unit.html) })
          // The questions under a step have a box and room to write the answer (Book I p. 116), so each
          // is a field; other text under a step stays text.
          for (const question of unit.questions) {
            if (question.kind === 'question') blocks.push({ id: uniqueId(`question-${slug(plainText(question.html)).slice(0, 40)}`), type: 'fill-in', label: english(question.html), multiline: true })
            else blocks.push(textBlock(question))
          }
          break
        case 'stats':
          closeChoice()
          blocks.push(...convertStats(unit.json, unit.line, flags, playbookId, uniqueId))
          break
      }
    }
    closeChoice()
  }

  for (const repeat of corrections.repeats ?? []) applyRepeat(blocks, repeat, flags, playbookId)
  if (startingText) {
    const starting = readStartingMoves(startingText.block, startingText.line, blocks, moveEntries, flags, playbookId)
    blocks.splice(blocks.indexOf(startingText.block) + 1, 0, { ...starting, id: uniqueId('starting-moves') })
  } else if (kind === 'playbook') flags.add('No "You start with …" line found in the moves section.', undefined, playbookId)
  resolveRequirements(pendingRequirements, moveEntries, playbookSlug, playbookId, flags, otherMoves)

  const playbook: Entry = {
    id: playbookId,
    kind,
    source: { type: 'book', book: 'I', page: firstPage },
    name: english(source.title),
    tags: [kind],
    blocks,
    links: moveEntries.map((e) => e.id),
  }
  return { entries: [playbook, ...moveEntries], flags: flags.flags }
}

function allBlockIds(blocks: Block[]): string[] {
  return blocks.flatMap((b) => [b.id, ...(b.type === 'choice' ? b.options.flatMap((o) => allBlockIds(o.details ?? [])) : [])])
}

const statNames: Record<string, StatKey> = {
  strength: 'STR', dexterity: 'DEX', intelligence: 'INT', wisdom: 'WIS', constitution: 'CON', charisma: 'CHA',
}

/**
 * Reads "(Requires …)": "level 6+", "the Heavy" (the playbook), "Strength +2 or higher", a move name,
 * "Wild Speech or Spirit Tongue" (one of them), "replaces Bulwark". Anything else stays text only (flagged).
 */
function resolveRequirements(
  pending: { entry: Entry; checkbox: CheckboxBlock; text: string; line: number }[],
  moves: Entry[],
  playbookSlug: string,
  playbookId: string,
  flags: FlagList,
  otherMoves: Map<string, string>,
): void {
  const ownMoves = new Map(moves.map((e) => [slug(e.name.en), e.id]))
  // A move of another playbook counts too ("Wild Speech or Spirit Tongue": Spirit Tongue is the Blessed's).
  const moveIdsByName = new Map([...otherMoves, ...ownMoves])
  for (const { entry, checkbox, text, line } of pending) {
    const rule: CheckboxRule = {}
    const link = (id: string) => {
      if (!entry.links.includes(id)) entry.links.push(id)
    }
    for (const part of text.split(/;\s*|,\s*(?:and\s+)?|\s+and\s+/)) {
      const level = /^level (\d+)\+$/i.exec(part)
      const stat = /^(\w+) \+(\d+) or higher$/i.exec(part)
      const replaces = /^replaces (.+)$/i.exec(part)
      const alternatives = part.split(/\s+or\s+/)
      const allMarks = /^all (\d+) marks in (.+)$/i.exec(part)
      if (level) rule.minimumLevel = Number(level[1])
      else if (slug(part) === playbookSlug) rule.requiresPlaybook = playbookId
      else if (stat && statNames[stat[1].toLowerCase()]) rule.requiresStat = { stat: statNames[stat[1].toLowerCase()], minimum: Number(stat[2]) }
      else if (replaces && moveIdsByName.has(slug(replaces[1]))) {
        rule.replaces = moveIdsByName.get(slug(replaces[1]))!
        link(rule.replaces)
      } else if (moveIdsByName.has(slug(part))) {
        const id = moveIdsByName.get(slug(part))!
        ;(rule.requires ??= []).push(id)
        link(id)
      } else if (alternatives.length > 1 && alternatives.every((a) => moveIdsByName.has(slug(a)))) {
        rule.requiresOneOf = alternatives.map((a) => moveIdsByName.get(slug(a))!)
        rule.requiresOneOf.forEach(link)
      } else if (allMarks && ownMoves.has(slug(allMarks[2]))) {
        rule.requiresAllMarks = ownMoves.get(slug(allMarks[2]))!
        link(rule.requiresAllMarks)
      } else flags.add(`The requirement "${part}" is kept as text only (not checked).`, line, entry.id)
    }
    checkbox.rule = rule
  }
}

/** The STATS line: a JSON object with the stat setup, damage die, HP and the tracks printed next to it. */
function convertStats(json: string, line: number, flags: FlagList, entryId: string, uniqueId: (id: string) => string): Block[] {
  const data = JSON.parse(json) as {
    gloss?: string
    die?: string
    hp?: string
    debilities?: [string, StatKey[]][]
    tracks?: string[]
  }
  const values = /Assign these scores: ([^.]+)\./.exec(data.gloss ?? '')?.[1]
  const baseHp = /(\d+)/.exec(data.hp ?? '')?.[1]
  const stats: StatsBlock = { id: uniqueId('stats'), type: 'stats' }
  if (values) stats.valuesToAssign = values.split(',').map((v) => Number(v.trim().replace('+', '')))
  else flags.add('Could not read the stat values to assign.', line, entryId)
  if (data.die) stats.damageDie = data.die
  if (baseHp) stats.baseHp = Number(baseHp)
  if (data.debilities) {
    stats.debilities = data.debilities.map(([name, statsOf]) => ({ id: slug(name), label: english(name), stats: statsOf }))
  }
  const blocks: Block[] = [{ id: uniqueId('heading/stats'), type: 'text', style: 'heading', text: english('Stats') }]
  if (data.gloss) blocks.push({ id: uniqueId('stats-text'), type: 'text', style: 'paragraph', text: english(data.gloss) })
  blocks.push(stats)
  for (const track of data.tracks ?? []) {
    if (track === 'Damage') continue // shown with the stats (damage die)
    if (track === 'XP') {
      // A counter, not a fixed row of boxes: XP needed is 6 + 2 × level (Level Up move), the same for
      // every playbook, so it's an app rule (step 4.3), and XP can go past it.
      blocks.push({ id: uniqueId('xp'), type: 'track', label: english('XP'), style: 'number' })
    } else if (track === 'HP') {
      blocks.push({ id: uniqueId('hp'), type: 'track', label: english('HP'), style: 'number', maximum: stats.baseHp })
    } else {
      blocks.push({ id: uniqueId(slug(track)), type: 'track', label: english(track), style: 'number' })
    }
  }
  return blocks
}

/**
 * Turns the choice blocks named in a hand correction into one repeat block (e.g. the Fox's tall
 * tales): the options are pooled and cut into the correction's parts (corrections.ts).
 */
function applyRepeat(blocks: Block[], repeat: RepeatCorrection, flags: FlagList, playbookId: string): void {
  const sources = repeat.from.map((id) => blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === id))
  if (sources.some((b) => !b)) {
    flags.add(`Hand correction "${repeat.id}": choice blocks ${repeat.from.join(', ')} not all found; left as they are.`, undefined, playbookId)
    return
  }
  const choices = sources as ChoiceBlock[]
  const pool = choices.flatMap((choice) => choice.options.map((option) => ({ option, from: choice })))
  const wanted = repeat.parts.reduce((sum, part) => sum + part.options, 0)
  if (pool.length !== wanted) {
    flags.add(`Hand correction "${repeat.id}": expected ${wanted} options, found ${pool.length}; left as they are.`, undefined, playbookId)
    return
  }

  const inner: Block[] = []
  let at = 0
  repeat.parts.forEach((part, index) => {
    const taken = pool.slice(at, at + part.options)
    at += part.options
    const options: ChoiceOption[] = []
    for (let i = 0; i < taken.length; i++) {
      const option: ChoiceOption = { ...taken[i].option }
      const label = part.labels?.[option.id]
      if (label) {
        option.label = english(label)
        option.id = slug(label)
        if (label.includes('___')) option.blank = true
      }
      const nestedCount = part.nested?.[taken[i].option.id]
      if (nestedCount) {
        const nestedLabel = option.label.en.replace(/\s*\((?:pick|choose) [^)]*\)\s*/i, '').trim()
        option.label = english(nestedLabel)
        option.id = slug(nestedLabel)
        const nestedOptions = taken.slice(i + 1, i + 1 + nestedCount).map((t) => t.option)
        option.details = [{ id: option.id, type: 'choice', label: english(nestedLabel), pick: 1, options: nestedOptions }]
        i += nestedCount
      }
      options.push(option)
    }
    const choice: ChoiceBlock = {
      id: `${repeat.id}-${index + 1}`,
      type: 'choice',
      label: english(part.label ?? taken[0].from.label.en),
      pick: part.pick,
      options,
    }
    if (part.minimumPick !== undefined) choice.minimumPick = part.minimumPick
    inner.push(choice)
  })
  if (repeat.fillIn) inner.push({ id: slug(repeat.fillIn), type: 'fill-in', label: english(repeat.fillIn), multiline: true })

  const first = blocks.indexOf(choices[0])
  const heading = blocks.slice(0, first).reverse().find((b) => b.type === 'text' && b.style === 'heading')
  const label = heading?.type === 'text' ? heading.text.en : repeat.itemLabel
  for (const choice of choices.slice(1)) blocks.splice(blocks.indexOf(choice), 1)
  blocks.splice(first, 1, { id: repeat.id, type: 'repeat', label: english(label), itemLabel: english(repeat.itemLabel), blocks: inner })
}

/** All text of some blocks, with choice labels ("… Well Versed in (pick 1) …"); options left out. */
function textOf(blocks: Block[]): string {
  return blocks.map((b) => (b.type === 'text' ? plainText(b.text.en) : b.type === 'choice' ? plainText(b.label.en) : '')).join(' ')
}

/**
 * Reads "You start with Dangerous, Hard to Kill, and either Armored OR Uncanny Reflexes." and the
 * moves the backgrounds give ("You gain the Rites of the Land move", "either Burgle or Light Fingers
 * (your choice) as an extra move").
 */
function readStartingMoves(
  text: Block,
  line: number,
  blocks: Block[],
  moves: Entry[],
  flags: FlagList,
  playbookId: string,
): Omit<StartingMovesBlock, 'id'> {
  const byName = new Map(moves.map((e) => [slug(e.name.en), e.id]))
  const find = (name: string): string | undefined => byName.get(slug(name.replace(/^(?:the|either)\s+/i, '')))
  const result: Omit<StartingMovesBlock, 'id'> = { type: 'starting-moves', moves: [], ofChoice: 0 }

  const sentence = plainText(text.type === 'text' ? text.text.en : '').replace(/^You start with\s+/, '').replace(/\.$/, '')
  for (const raw of sentence.split(/\s*[;,]\s*|\s+(?:and|plus)\s+/)) {
    const piece = raw.replace(/^(?:and|plus|either)\s+/i, '').trim()
    if (!piece) continue
    const background = /^(\d+|any) (?:moves? )?from your Background$/i.exec(piece)
    const ofChoice = /^(\d+) (?:more |other moves |moves? )?of your choice$/i.exec(piece)
    if (background) result.backgroundCount = background[1] === 'any' ? 'all' : Number(background[1])
    else if (ofChoice) result.ofChoice = Number(ofChoice[1])
    else if (/\sOR\s/.test(piece)) {
      const group = piece.split(/\s+OR\s+/).map(find)
      if (group.every(Boolean)) (result.oneOf ??= []).push(group as string[])
      else flags.add(`Starting moves: "${piece}" names a move that wasn't found.`, line, playbookId)
    } else {
      const id = find(piece)
      if (id) result.moves.push(id)
      else flags.add(`Starting moves: "${piece}" was not understood.`, line, playbookId)
    }
  }

  // The moves each background gives.
  const background = blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'background')
  for (const option of background?.options ?? []) {
    const plain = textOf(option.details ?? [])
    const given: BackgroundMoves = { moves: [] }
    const either = /either ([^()]+?) or ([^()]+?) \(your choice\) as an extra move/i.exec(plain)
    if (either) {
      const group = [find(either[1]), find(either[2])]
      if (group.every(Boolean)) given.oneOf = [group as string[]]
      else flags.add(`Background "${option.label.en}": "${either[0]}" names a move that wasn't found.`, line, playbookId)
    }
    // "You gain the Rites of the Land move", "start with both the X move and the Y move", "Take the Danu's Grasp move";
    // not "if you take the Formidable move", nor "the Earth Mother as foul things begin to move" (names are title case).
    for (const match of plain.matchAll(/\b(?:gain|get|with|both|Take|and) the ([A-Z][\w'’]*(?: (?:[A-Z][\w'’]*|of|the|a|an|with|on|in|to|and|is))*) move\b/g)) {
      const id = find(match[1])
      if (id && !given.moves.includes(id)) given.moves.push(id)
      else if (!id) flags.add(`Background "${option.label.en}": "${match[0]}" names a move that wasn't found.`, line, playbookId)
    }
    if (given.moves.length || given.oneOf) (result.fromBackground ??= {})[option.id] = given.oneOf ? given : { moves: given.moves }
  }
  if (result.backgroundCount !== undefined && !result.fromBackground) {
    flags.add('Starting moves: "from your Background", but no background names a move.', line, playbookId)
  }

  // The moves printed already ticked should be the fixed ones.
  const ticked = moves.filter((e) => e.blocks.some((b) => b.type === 'checkbox' && b.id === 'taken' && b.startsChecked)).map((e) => e.id)
  if (ticked.join() !== result.moves.join()) {
    flags.add(`Starting moves: the text names ${result.moves.join(', ') || 'none'}, but ticked in the book are ${ticked.join(', ') || 'none'}.`, line, playbookId)
  }
  return result
}
