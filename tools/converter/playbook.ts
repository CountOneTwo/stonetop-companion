// Converts one playbook file (e.g. book1/the-heavy.txt) into entries:
// the playbook itself, plus one entry per playbook move.
import type {
  Block,
  CheckboxBlock,
  CheckboxRule,
  ChoiceBlock,
  ChoiceOption,
  Entry,
  StatKey,
  StatsBlock,
  TextStyle,
} from '../../src/core/model'
import { sectionIds, type PlaybookCorrections } from './corrections'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug, titleCase, trimLeadingSeparator } from './inline'
import { parseSource, type Marker } from './markers'
import { convertMoveBody, type BodyItem } from './moveBody'

/** A C/CX/C2 line with the lines that belong to it. */
type OptionUnit = {
  kind: 'option'
  tag: string
  html: string
  line: number
  page: number
  timesTakeable?: number
  followers: BodyItem[]
  /** "Weapons of war: choose up to 3": the ◇ lines that follow are its own options. */
  subOptions: { html: string; line: number }[]
}
type Unit =
  | OptionUnit
  | { kind: 'item'; item: BodyItem }
  | { kind: 'write'; html: string; line: number }
  | { kind: 'step'; number: number; html: string; line: number; questions: BodyItem[] }
  | { kind: 'stats'; json: string; line: number }

type Section = { heading: string; line: number; units: Unit[] }

const itemKinds: Record<string, BodyItem['kind']> = { P: 'paragraph', B: 'bullet', Q: 'question', E: 'stat-line' }

/** Groups the markers into sections (by H2 heading) and units (options, text lines, steps, …). */
function readSections(markers: Marker[]): { intro: BodyItem[]; sections: Section[]; firstPage?: number } {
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
        if (!section) break
        if (step) {
          step.questions.push({ kind: 'question', html, line: m.line })
        } else if (option && /choose up to \d+/i.test(option.html) && html.startsWith('◇')) {
          option.subOptions.push({ html, line: m.line })
        } else {
          option = { kind: 'option', tag: m.tag, html, line: m.line, page, followers: [], subOptions: [] }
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
        // A line like "But folks are less keen to discuss… (pick 1 or 2)" starts a new group, it doesn't belong to the option before.
        if (/\(pick \d+/i.test(plainText(html))) option = undefined
        if (!section) intro.push(item)
        else if (step) step.questions.push(item)
        else if (option) option.followers.push(item)
        else section.units.push({ kind: 'item', item })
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
function splitName(html: string): { name: string; rest: string; marks: number } {
  const match = /^(◇*\s*)<b>(.*?)<\/b>(.*)$/.exec(html)
  if (!match) return { name: plainText(html), rest: '', marks: 0 }
  let rest = match[3]
  const marks = /^\s*(◇+)/.exec(rest)?.[1].length ?? 0
  if (marks > 0) rest = rest.replace(/^\s*◇+/, '')
  const raw = plainText(match[2])
  let name = raw === raw.toUpperCase() ? titleCase(raw) : raw
  // "<b>The Steplands</b> (Hillfolk): …" → the bracket belongs to the name.
  const bracket = /^\s*(\([^)]*\))\s*:\s*(.*)$/.exec(rest)
  if (bracket) {
    name = `${name} ${plainText(bracket[1])}`
    rest = bracket[2]
  }
  return { name, rest: trimLeadingSeparator(rest), marks }
}

/** A gear line like "<b>Mace</b> or <b>flail</b>, iron (<i>close</i>, …)": the name is everything before the first comma or bracket. */
function splitGearName(html: string): { name: string; rest: string } {
  const at = html.search(/,|\(/)
  if (at < 0) return { name: plainText(html), rest: '' }
  return { name: plainText(html.slice(0, at)), rest: trimLeadingSeparator(cleanInline(html.slice(at))) }
}

/** "Background (Choose 1)" → label "Background", pick 1. */
function readHeading(heading: string): { label: string; pick?: number } {
  const match = /^(.*?)\s*\((?:choose|pick) (\d+)\)$/i.exec(heading)
  return match ? { label: match[1], pick: Number(match[2]) } : { label: heading }
}

const textStyles: Record<BodyItem['kind'], TextStyle> = {
  paragraph: 'paragraph',
  bullet: 'bullet',
  question: 'question',
  'stat-line': 'bullet',
}

export type PlaybookResult = { entries: Entry[]; flags: Flag[] }

export function convertPlaybook(text: string, file: string, corrections: PlaybookCorrections = {}): PlaybookResult {
  const source = parseSource(text)
  const flags = new FlagList(file)
  const playbookSlug = slug(source.title)
  const playbookId = `playbook/${playbookSlug}`
  const { intro, sections, firstPage } = readSections(source.markers)

  const blocks: Block[] = []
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

  for (const item of intro) blocks.push(textBlock(item))

  const moveEntries: Entry[] = []
  /** Requirements are resolved once all moves are known. */
  const pendingRequirements: { entry: Entry; checkbox: CheckboxBlock; text: string; line: number }[] = []

  /** An option of a choice: its label and the blocks that come with it. */
  const convertOption = (unit: OptionUnit, choiceId: string, takenIds: Set<string>): ChoiceOption => {
    const { name, rest } = splitName(unit.html)
    let optionId = slug(name)
    for (let n = 2; takenIds.has(optionId); n++) optionId = `${slug(name)}-${n}`
    takenIds.add(optionId)
    const prefix = `${choiceId}/${optionId}/`
    const items: BodyItem[] = [...(rest ? [{ kind: 'paragraph' as const, html: rest, line: unit.line }] : []), ...unit.followers]
    const option: ChoiceOption = { id: optionId, label: english(name) }
    const details: Block[] = convertMoveBody(items, prefix)
    details.forEach((block) => usedIds.add(block.id))

    const nested = /choose up to (\d+)/i.exec(rest)
    if (nested && unit.subOptions.length > 0) {
      const subIds = new Set<string>()
      const subChoice: ChoiceBlock = {
        id: uniqueId(`${choiceId}/${optionId}`),
        type: 'choice',
        label: english(name),
        pick: Number(nested[1]),
        minimumPick: 0,
        options: unit.subOptions.map((sub) => {
          const parts = splitGearName(sub.html.replace(/^◇\s*/, ''))
          let id = slug(parts.name)
          for (let n = 2; subIds.has(id); n++) id = `${slug(parts.name)}-${n}`
          subIds.add(id)
          return {
            id,
            label: english(parts.name),
            details: parts.rest
              ? [{ id: uniqueId(`${choiceId}/${optionId}/${id}/text`), type: 'text', style: 'paragraph', text: english(parts.rest) }]
              : undefined,
          }
        }),
      }
      details.push(subChoice)
      flags.add(`"${name}": the ◇ in front of each option is kept out of the label; what it means for gear (uses or load) is decided in phase 5.`, unit.line, playbookId)
    }

    const last = items.at(-1)
    if (last && plainText(last.html).endsWith(':') && !(nested && unit.subOptions.length > 0)) {
      flags.add(`"${name}" ends with ":" but nothing follows; probably a line to write on (add a fill-in?).`, last.line, playbookId)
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
    if (sectionSlug === 'moves') {
      for (const unit of section.units) {
        if (unit.kind === 'item') {
          blocks.push(textBlock(unit.item))
          flags.add('Starting moves: check that the ticked moves and the "either … or" choice match this text (only ticks are structured).', unit.item.line, playbookId)
        } else if (unit.kind !== 'option') {
          flags.add(`Unexpected ${unit.kind} in the moves section.`, unit.line, playbookId)
        }
      }
      for (const unit of section.units) {
        if (unit.kind !== 'option') continue
        const { name, rest, marks } = splitName(unit.html)
        const id = `move/${playbookSlug}/${slug(name)}`
        const items: BodyItem[] = [...(rest ? [{ kind: 'paragraph' as const, html: rest, line: unit.line }] : []), ...unit.followers]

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
        if (unit.tag === 'CX') checkbox.startsChecked = true
        if (unit.timesTakeable) checkbox.timesTakeable = unit.timesTakeable
        const moveBlocks: Block[] = [checkbox]
        if (requirement) {
          moveBlocks.push({ id: 'requirement', type: 'text', style: 'requirement', text: english(`(Requires ${requirement.text})`) })
        }
        moveBlocks.push(...convertMoveBody(items))
        if (marks > 0) moveBlocks.push({ id: 'marks', type: 'track', label: english(name), style: 'boxes', maximum: marks })

        const entry: Entry = {
          id,
          kind: 'move',
          source: { type: 'book', book: 'I', page: unit.page || undefined },
          name: english(name),
          tags: ['playbook-move', playbookSlug],
          blocks: moveBlocks,
          links: [playbookId],
        }
        moveEntries.push(entry)
        if (requirement) pendingRequirements.push({ entry, checkbox, text: requirement.text, line: requirement.line })
      }
      blocks.push({ id: uniqueId('moves'), type: 'entry-list', label: english('Moves'), entryIds: moveEntries.map((e) => e.id) })
      continue
    }

    // ---- Sections printed as several lines of options ("choose 1 on each line") ----
    const groups = corrections.optionGroups?.[sectionSlug]
    if (groups) {
      const options = section.units.filter((u): u is OptionUnit => u.kind === 'option')
      for (const unit of section.units) if (unit.kind === 'item') blocks.push(textBlock(unit.item))
      const total = groups.reduce((a, b) => a + b, 0)
      if (total !== options.length) {
        flags.add(`Hand correction expects ${total} options in "${label}", the source has ${options.length}.`, section.line, playbookId)
      }
      let start = 0
      groups.forEach((size, index) => {
        const choiceId = uniqueId(`${baseId}-${index + 1}`)
        const taken = new Set<string>()
        blocks.push({
          id: choiceId,
          type: 'choice',
          label: english(label),
          pick: 1,
          options: options.slice(start, start + size).map((unit) => convertOption(unit, choiceId, taken)),
        })
        start += size
      })
      continue
    }

    // ---- Everything else: choices, text, steps, fill-ins, stats ----
    let choice: (ChoiceBlock & { taken: Set<string> }) | undefined
    let groupCount = 0
    const preamblePick = (): number | undefined => {
      for (const unit of section.units) {
        if (unit.kind === 'item') {
          const match = /\bpick (\d+)\b/i.exec(plainText(unit.item.html))
          if (match) return Number(match[1])
        }
      }
      return undefined
    }
    const closeChoice = () => {
      if (choice) {
        const { taken: _taken, ...block } = choice
        blocks.push(block)
      }
      choice = undefined
    }
    const openChoice = (choiceLabel: string, pick: number, minimumPick?: number) => {
      closeChoice()
      groupCount++
      const wanted = groupCount === 1 && !hasManyGroups(section) ? baseId : `${baseId}-${groupCount}`
      choice = { id: uniqueId(wanted), type: 'choice', label: english(choiceLabel), pick, options: [], taken: new Set() }
      if (minimumPick !== undefined) choice.minimumPick = minimumPick
    }

    for (const unit of section.units) {
      switch (unit.kind) {
        case 'item': {
          const plain = plainText(unit.item.html)
          const pickMatch = /\(pick (\d+)(?: or (\d+))?\)/i.exec(plain)
          if (pickMatch) {
            // A new group, e.g. "But folks are less keen to discuss… (pick 1 or 2)".
            let groupLabel = unit.item.html.replace(/\s*\(pick [^)]*\)\s*/i, ' ').trim()
            if (!groupLabel) {
              // The pick stands on its own line: the line before is the group's label.
              closeChoice()
              const previous = blocks.at(-1)
              if (previous?.type === 'text' && previous.style === 'paragraph') {
                blocks.pop()
                groupLabel = previous.text.en
              }
            }
            const low = Number(pickMatch[1])
            const high = pickMatch[2] ? Number(pickMatch[2]) : low
            openChoice(groupLabel, high, high !== low ? low : undefined)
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
            openChoice(label, pick ?? 1)
          }
          choice!.options.push(convertOption(unit, choice!.id, choice!.taken))
          break
        }
        case 'write':
          closeChoice()
          blocks.push({ id: uniqueId(/called/i.test(unit.html) ? 'name' : slug(unit.html)), type: 'fill-in', label: english(unit.html) })
          break
        case 'step':
          closeChoice()
          blocks.push({ id: uniqueId(`step-${unit.number}`), type: 'text', style: 'step', number: unit.number, text: english(unit.html) })
          for (const question of unit.questions) blocks.push(textBlock(question))
          break
        case 'stats':
          closeChoice()
          blocks.push(...convertStats(unit.json, unit.line, flags, playbookId, uniqueId))
          break
      }
    }
    closeChoice()
  }

  // Resolve "(Requires …)" now that all moves are known.
  const moveIdsByName = new Map(moveEntries.map((e) => [slug(e.name.en), e.id]))
  const statNames: Record<string, StatKey> = {
    strength: 'STR', dexterity: 'DEX', intelligence: 'INT', wisdom: 'WIS', constitution: 'CON', charisma: 'CHA',
  }
  for (const { entry, checkbox, text, line } of pendingRequirements) {
    const rule: CheckboxRule = {}
    for (const part of text.split(/,\s*|\s+and\s+/)) {
      const level = /^level (\d+)\+$/i.exec(part)
      const stat = /^(\w+) \+(\d+) or higher$/i.exec(part)
      if (level) rule.minimumLevel = Number(level[1])
      else if (slug(part) === playbookSlug) rule.requiresPlaybook = playbookId
      else if (stat && statNames[stat[1].toLowerCase()]) rule.requiresStat = { stat: statNames[stat[1].toLowerCase()], minimum: Number(stat[2]) }
      else if (moveIdsByName.has(slug(part))) {
        const id = moveIdsByName.get(slug(part))!
        ;(rule.requires ??= []).push(id)
        if (!entry.links.includes(id)) entry.links.push(id)
      } else flags.add(`Could not read the requirement "${part}".`, line, entry.id)
    }
    checkbox.rule = rule
  }

  const playbook: Entry = {
    id: playbookId,
    kind: 'playbook',
    source: { type: 'book', book: 'I', page: firstPage },
    name: english(source.title),
    tags: ['playbook'],
    blocks,
    links: moveEntries.map((e) => e.id),
  }
  return { entries: [playbook, ...moveEntries], flags: flags.flags }
}

/** True if a section holds several "(pick …)" groups, so their ids get numbers. */
function hasManyGroups(section: Section): boolean {
  return section.units.filter((u) => u.kind === 'item' && /\(pick \d+/i.test(plainText(u.item.html))).length > 1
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
