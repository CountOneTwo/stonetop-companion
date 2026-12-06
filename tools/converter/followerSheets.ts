// Converts the inserts that are follower sheets: Initiates of Danu, Crew, Animal Companion, and the
// generic Followers sheet. These are printed forms, and the extraction flattened them: labels run into
// their text ("Instinct Pick 1."), tags share a line ("<i>cautious clever fast</i>"), and the "Max." of
// the HP box lands in the middle of a move. This module rebuilds them as blocks:
//   - stats (HP, armor, damage), an HP track and a Loyalty track per follower;
//   - "Label Pick N." + its lines → a choice (a type's "Pick N more:" → a nested choice);
//   - the moves printed at the bottom (Order Followers, …) → the insert's own moves.
// Lines that hold several options are split: tag-only lines by word, others by a hand correction
// (corrections.ts → splitOptionLines), flagged until checked against the book.
import type { Block, CheckboxBlock, ChoiceBlock, ChoiceOption, Entry, RepeatBlock, StatsBlock, TextBlock } from '../../src/core/model'
import type { PlaybookCorrections } from './corrections'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug, titleCase } from './inline'
import { convertInsert } from './insert'
import { parseSource, type Marker } from './markers'
import { convertMoveBody, type BodyItem } from './moveBody'

export type FollowerSheetResult = { entries: Entry[]; flags: Flag[] }

const html = (m: Marker | undefined) => cleanInline(m?.args[0] ?? '')
const isMoveName = (m: Marker) => m.tag === 'P' && /^<b>[A-Z][A-Z '’&-]+<\/b>$/.test(html(m))

/** Splits a line that holds several options. */
function splitLine(raw: string, corrections: PlaybookCorrections): string[] {
  const fixed = corrections.splitOptionLines?.[raw]
  if (fixed) return fixed
  // "<i>cautious clever fast mimic sharp-eyed</i>": one tag per word.
  const tags = /^<i>([^<,()]+)<\/i>$/.exec(raw.trim())
  if (tags && tags[1].trim().includes(' ')) return tags[1].trim().split(/\s+/).map((tag) => `<i>${tag}</i>`)
  return [raw]
}

/** An option; "Bird (falcon, eagle, owl, buzzard, magpie, )" ends with a blank to write in. */
function option(labelHtml: string, taken: Set<string>): ChoiceOption {
  let label = cleanInline(labelHtml)
  let blank = false
  if (/,\s*\)$/.test(label)) {
    label = label.replace(/,\s*\)$/, ', ___)')
    blank = true
  }
  let id = slug(label) || 'option'
  for (let n = 2; taken.has(id); n++) id = `${slug(label)}-${n}`
  taken.add(id)
  return { id, label: english(label), ...(blank ? { blank: true } : {}) }
}

/**
 * The Crew's individuals (decided 2026-12-06): "When one stands out, give them a name, a tag, and one
 * or more traits." The book's lists of names, tags and traits become picks, each with a line to write
 * your own; as many individuals as you like. "One or more" traits: up to 3, the count can be settled.
 */
function individualsForm(all: string, flags: FlagList, insertId: string, line: number): RepeatBlock {
  const m = /<b>Names:<\/b>(.*)<b>Tags:<\/b>(.*)<b>Traits:<\/b>(.*)$/.exec(all)
  if (!m) flags.add('The Crew’s names, tags and traits could not be read.', line, insertId)
  const list = (part = '') =>
    plainText(part)
      .split(',')
      .map((word) => word.trim().replace(/_{2,}/g, '___'))
      .filter(Boolean)
  const pickFrom = (id: string, label: string, words: string[], pick: number, minimumPick?: number): ChoiceBlock => {
    const taken = new Set<string>()
    const options = words.map((word) => ({ ...option(word, taken), ...(word.includes('___') ? { blank: true } : {}) }))
    options.push({ id: 'write-in', label: english('___'), blank: true })
    return { id, type: 'choice', label: english(label), pick, ...(minimumPick !== undefined ? { minimumPick } : {}), options }
  }
  return {
    id: 'individuals',
    type: 'repeat',
    label: english('Individuals'),
    itemLabel: english('Individual'),
    blocks: [
      // Names are the same in German.
      { ...pickFrom('name', 'Name', list(m?.[1]), 1), options: pickFrom('name', 'Name', list(m?.[1]), 1).options.map((o) => (o.blank ? o : { ...o, label: { en: o.label.en, de: o.label.en } })) },
      // Tags are printed in italics, as everywhere.
      pickFrom('tag', 'Tag', list(m?.[2]).map((word) => `<i>${word}</i>`), 1),
      pickFrom('traits', 'Traits', list(m?.[3]), 3, 1),
    ],
  }
}

/** "HP 5; Armor 1 (size); Damage d4 (hand)" / "HP 6; Armor 0 HP" / "Damage bronze knife d4 (hand)". */
function readStats(plain: string, stats: StatsBlock): void {
  const hp = /\bHP (\d+)/.exec(plain)
  const armor = /\bArmor (\d+)/.exec(plain)
  const damage = /\bDamage [^;]*?\b(d\d+(?:[+-]\d+)?)/.exec(plain)
  if (hp) stats.baseHp = Number(hp[1])
  if (armor) stats.armor = Number(armor[1])
  if (damage) stats.damageDie = damage[1]
}

/** The moves printed at the bottom of a sheet: "<b>ORDER FOLLOWERS</b>" and the lines after it. */
function readMoves(markers: Marker[], insertSlug: string, insertId: string): Entry[] {
  const moves: Entry[] = []
  let current: { name: string; items: BodyItem[]; line: number } | undefined
  const finish = () => {
    if (!current) return
    const name = titleCase(plainText(current.name))
    moves.push({
      id: `move/${insertSlug}/${slug(name)}`,
      kind: 'move',
      source: { type: 'book', book: 'I' },
      name: english(name),
      tags: ['insert-move', insertSlug],
      // Always in play while you have the insert.
      blocks: [{ id: 'taken', type: 'checkbox', label: english(name), startsChecked: true }, ...convertMoveBody(current.items)],
      links: [insertId],
    })
  }
  for (const m of markers) {
    if (isMoveName(m)) {
      finish()
      current = { name: html(m), items: [], line: m.line }
    } else if (current && (m.tag === 'P' || m.tag === 'B')) {
      current.items.push({ kind: m.tag === 'B' ? 'bullet' : 'paragraph', html: html(m), line: m.line })
    }
  }
  finish()
  return moves
}

/** A sheet's own page number (the first PAGE marker). */
const firstPage = (markers: Marker[]) => Number(markers.find((m) => m.tag === 'PAGE')?.args[0]) || undefined

/**
 * Crew and Animal Companion: one follower, described by the sheet's sections.
 * Initiates of Danu: several ready-made followers, one per H3 heading.
 */
export function convertFollowerSheet(text: string, file: string, corrections: PlaybookCorrections = {}): FollowerSheetResult {
  const source = parseSource(text)
  const flags = new FlagList(file)
  const insertSlug = slug(source.title)
  const insertId = `insert/${insertSlug}`
  if (insertSlug === 'followers') return convertFollowersSheet(text, file, corrections)

  const markers = source.markers.filter((m) => !['PAGE', 'PB', 'ICON'].includes(m.tag))
  const movesFrom = markers.findIndex(isMoveName)
  const body = movesFrom >= 0 ? markers.slice(0, movesFrom) : markers
  const moves = movesFrom >= 0 ? readMoves(markers.slice(movesFrom), insertSlug, insertId) : []

  const blocks: Block[] = []
  const used = new Set<string>()
  const uniqueId = (wanted: string) => {
    let id = wanted
    for (let n = 2; used.has(id); n++) id = `${wanted}-${n}`
    used.add(id)
    return id
  }
  const text_ = (htmlText: string, style: 'paragraph' | 'heading' | 'bullet' = 'paragraph') =>
    blocks.push({ id: uniqueId(style === 'heading' ? `heading/${slug(htmlText)}` : 'text'), type: 'text', style, text: english(htmlText) })

  // The intro: the sheet's title is glued in front of it ("Crew Marshal, your Crew is …").
  const introAt = body.findIndex((m) => m.tag === 'P')
  if (introAt >= 0) text_(html(body[introAt]).replace(new RegExp(`^${source.title}\\s+`), ''))

  const isInitiates = body.some((m) => m.tag === 'H3')
  if (isInitiates) {
    convertInitiates(body.slice(introAt + 1), blocks, uniqueId, corrections, flags, insertId)
  } else {
    convertOneFollower(body.slice(introAt + 1), blocks, uniqueId, corrections, flags, insertId)
  }
  if (moves.length) blocks.push({ id: uniqueId('moves'), type: 'entry-list', label: english('Moves'), entryIds: moves.map((m) => m.id) })
  if (corrections.splitOptionLines && !corrections.splitOptionLinesChecked) {
    for (const [line, parts] of Object.entries(corrections.splitOptionLines)) {
      flags.add(`The line "${plainText(line)}" was split into ${parts.length} options (${parts.map(plainText).join(' / ')}); check against the book.`, undefined, insertId)
    }
  }

  const insert: Entry = {
    id: insertId,
    kind: 'insert',
    source: { type: 'book', book: 'I', page: firstPage(source.markers) },
    name: english(source.title),
    tags: ['insert', 'follower-sheet'],
    blocks,
    links: moves.map((m) => m.id),
  }
  for (const move of moves) move.source = { type: 'book', book: 'I', page: insert.source.type === 'book' ? insert.source.page : undefined }
  return { entries: [insert, ...moves], flags: flags.flags }
}

type UniqueId = (wanted: string) => string

/** Crew, Animal Companion: sections like "Tags …", "Type Pick 1.", "Instinct Pick 1.", "Cost Pick 1. Loyalty ◇◇◇". */
function convertOneFollower(markers: Marker[], blocks: Block[], uniqueId: UniqueId, corrections: PlaybookCorrections, flags: FlagList, insertId: string): void {
  const stats: StatsBlock = { id: uniqueId('stats'), type: 'stats' }
  let statsAdded = false
  const addStats = () => {
    if (statsAdded) return
    statsAdded = true
    blocks.push(stats, { id: uniqueId('hp'), type: 'track', label: english('HP'), style: 'number' })
  }
  let choice: (ChoiceBlock & { taken: Set<string> }) | undefined
  let typeOption: ChoiceOption | undefined
  let nested: (ChoiceBlock & { taken: Set<string> }) | undefined
  const close = () => {
    if (choice?.label.en === 'Inventory' && corrections.inventoryBlankLines) {
      // The lines to write your own gear on, with the load printed in front.
      corrections.inventoryBlankLines.forEach((load, n) => choice!.options.push({ id: `line-${n + 1}`, label: english('___'), blank: true, load }))
      choice.pick = choice.options.length
    }
    // The Crew's gear is theirs: it counts toward their load, not the Marshal's (decided 2026-12-06).
    if (choice?.label.en === 'Inventory') choice.followersOwn = true
    if (choice) {
      const { taken: _taken, ...block } = choice
      if (block.options.length) blocks.push(block)
    }
    choice = undefined
    typeOption = undefined
    nested = undefined
  }
  const open = (label: string, pick: number, minimumPick?: number) => {
    close()
    choice = { id: uniqueId(slug(label)), type: 'choice', label: english(label), pick, options: [], taken: new Set() }
    if (minimumPick !== undefined) choice.minimumPick = minimumPick
  }

  for (let i = 0; i < markers.length; i++) {
    const m = markers[i]
    const h = html(m)
    const plain = plainText(h)
    if (m.tag === 'HR') {
      // The line after a type's traits is a blank trait to write in (the extraction shows it as a divider).
      if (nested) {
        nested.options.push({ id: 'write-in', label: english('___'), blank: true })
        // One trait is printed ticked, on top of the "Pick N more" (Bird: tiny); like the Crew's group.
        const ticked = corrections.preTickedTraits?.[plainText(typeOption?.label.en ?? '').split(' ')[0]]
        const trait = nested.options.find((o) => o.id === ticked)
        if (trait) {
          trait.startsChecked = true
          nested.pick++
        } else if (ticked) flags.add(`Pre-ticked trait "${ticked}" not found.`, m.line, insertId)
      }
      // So is the line after the Tags, Instinct and Cost lists (checked against the book, 2026-12-06).
      // (The Crew also has a divider right under each heading, before any option: not a blank.)
      else if (choice && /^(Tags|Instinct|Cost)$/.test(choice.label.en) && choice.options.length > 0 && !choice.options.some((o) => o.id === 'write-in')) {
        const count = corrections.writeInCounts?.[choice.label.en] ?? 1
        for (let n = 1; n <= count; n++) choice.options.push({ id: n === 1 ? 'write-in' : `write-in-${n}`, label: english('___'), blank: true })
      }
      nested = undefined
      continue
    }
    if (m.tag === 'P') {
      const form = /^<b>([^<]*)<\/b>$/.exec(h)
      const pick = /^(\w+) Pick (\d+)\.\s*(.*)$/.exec(plain)
      const starts = /Starts at (\d+) ea\. Starts at (\d+) Starts at (d\d+)/.exec(plain)
      const more = /^Pick (\d+) more:\s*(.*)$/.exec(h)
      const section = /^(Tags|Inventory|Individuals) (.+)$/.exec(h)
      if (form) {
        // The form's labels ("HP Armor Damage Name"): a name to write in, and the HP.
        close()
        if (/\bName\b/.test(form[1])) blocks.push({ id: uniqueId('name'), type: 'fill-in', label: english('Name') })
        addStats()
      } else if (starts) {
        stats.baseHp = Number(starts[1])
        stats.armor = Number(starts[2])
        stats.damageDie = starts[3]
      } else if (/^Max\. \[/.test(plain)) {
        // "Max. [ ] See Type See Type Damage tags": the rest of the form's labels.
      } else if (pick) {
        const [, label, count, rest] = pick
        close()
        blocks.push({ id: uniqueId(`heading/${slug(label)}`), type: 'text', style: 'heading', text: english(label) })
        // "Cost Pick 1. Loyalty ◇◇◇": the Loyalty boxes stand next to the cost.
        const loyalty = /Loyalty\s*(◇+)/.exec(rest)
        if (loyalty) blocks.push({ id: uniqueId('loyalty'), type: 'track', label: english('Loyalty'), style: 'boxes', maximum: loyalty[1].length })
        open(label, Number(count))
      } else if (more && typeOption) {
        // A type's "Pick 4 more: Improved damage die (d6)": the first options stand after the colon.
        nested = { id: `${typeOption.id}-traits`, type: 'choice', label: english(`Pick ${more[1]} more`), pick: Number(more[1]), options: [], taken: new Set() }
        if (corrections.traitExtraPicks) nested.extraPicks = corrections.traitExtraPicks
        for (const part of more[2] ? splitLine(more[2], corrections) : []) nested.options.push(option(part, nested.taken))
        typeOption.details = [...(typeOption.details ?? []), nested]
      } else if (typeOption && /^<b>HP<\/b>/.test(h)) {
        // A type's stats: "HP 5; Armor 1 (size); Damage d4 (hand)".
        const own: StatsBlock = { id: `${typeOption.id}-stats`, type: 'stats' }
        readStats(plain, own)
        typeOption.details = [...(typeOption.details ?? []), { id: `${typeOption.id}-text`, type: 'text', style: 'paragraph', text: english(h) }, own]
      } else if (section) {
        close()
        blocks.push({ id: uniqueId(`heading/${slug(section[1])}`), type: 'text', style: 'heading', text: english(section[1]) })
        let rest = section[2]
        // "Inventory 3 ◇ or fewer is a light load;" goes on in the next line.
        while (markers[i + 1]?.tag === 'P' && /;$/.test(plainText(rest))) rest = `${rest} ${html(markers[++i])}`
        blocks.push({ id: uniqueId('text'), type: 'text', style: 'paragraph', text: english(rest) })
        if (section[1] === 'Tags') open('Tags', 2)
        if (section[1] === 'Inventory') open('Inventory', 0, 0)
      } else if (/^◇/.test(plain) && choice?.label.en === 'Inventory') {
        // The crew's gear: ◇ in front is its load; after the name, ○ are uses or ammo to mark off.
        const load = /^◇+/.exec(plain)![0].length
        const name = plainText(/<b>([^<]+)<\/b>/.exec(h)?.[1] ?? '')
        const fix = corrections.inventoryFixes?.[name]
        const label = (fix?.label ?? h.replace(/^◇+\s*/, '')).replace(/◇/g, '○')
        const uses = fix?.uses ?? (label.match(/○/g) ?? []).length
        const item: ChoiceOption = { ...option(label, choice.taken), load }
        if (uses) item.details = [{ id: `${item.id}-uses`, type: 'track', label: english(/all out/.test(label) ? 'Ammo' : 'Uses'), style: 'boxes', maximum: uses, ...(fix?.prosperityUses ? { prosperityUses: fix.prosperityUses } : {}) }]
        choice.options.push(item)
        choice.pick = choice.options.length
      } else if (/^•\s*/.test(h) && choice) {
        // "• <i>group hardy …</i>": the box in front of the first tag is printed ticked.
        splitLine(h.replace(/^•\s*/, ''), corrections).forEach((part, n) => {
          const o = option(part, choice!.taken)
          if (n === 0) {
            o.startsChecked = true
            choice!.pick++
          }
          choice!.options.push(o)
        })
      } else if (/^<b>Names:<\/b>/.test(h)) {
        // The Crew's "Names: … Tags: … Traits: …", over several lines: a form to fill in per individual.
        close()
        let all = h
        while (markers[i + 1]?.tag === 'P' && !/^<b>[A-Z ]+<\/b>$/.test(html(markers[i + 1]))) all = `${all} ${html(markers[++i])}`
        blocks.push(individualsForm(all, flags, insertId, m.line))
      } else if (/, pick (\d+):$/.test(plain)) {
        // "Each time you take Beast of Legend, pick 1:": that move can be taken twice, so up to 2.
        open(h.replace(/:$/, ''), 2, 0)
      } else {
        close()
        blocks.push({ id: uniqueId('text'), type: 'text', style: 'paragraph', text: english(h) })
      }
      continue
    }
    if (m.tag === 'C') {
      const requires = /^(.*?)\s*\(requires ([^)]+)\)$/i.exec(h)
      if (requires) {
        // "exceptional (requires Heroes to the Last)": a box of its own.
        close()
        const box: CheckboxBlock = { id: uniqueId(slug(requires[1])), type: 'checkbox', label: english(requires[1]) }
        const move = requires[2].trim()
        if (/^Heroes to the Last$/i.test(move)) box.rule = { requires: ['move/the-marshal/heroes-to-the-last'] }
        else flags.add(`The requirement "${move}" is kept as text only.`, m.line, insertId)
        blocks.push(box, { id: uniqueId('text'), type: 'text', style: 'requirement', text: english(`(requires ${move})`) })
        continue
      }
      if (!choice) {
        flags.add(`An option without a "Pick N" before it: "${plain}".`, m.line, insertId)
        continue
      }
      if (nested) {
        // A type's traits, until the divider line before the next type.
        for (const part of splitLine(m.args[0] ?? '', corrections)) nested.options.push(option(part, nested.taken))
      } else if (choice.label.en === 'Type') {
        typeOption = option(h, choice.taken)
        choice.options.push(typeOption)
      } else {
        for (const part of splitLine(m.args[0] ?? '', corrections)) choice.options.push(option(part, choice.taken))
      }
    }
  }
  close()
  linkBeastOfLegend(blocks, flags, insertId)
  // No stats of its own (the Animal Companion's come with its type).
  if (stats.baseHp === undefined && stats.armor === undefined && !stats.damageDie) blocks.splice(blocks.indexOf(stats), 1)
}

/**
 * Beast of Legend's "They get +4 HP and +1 armor": picking it ticks the write-in trait of the companion's
 * type and writes "+4 HP, +1 armor" there. So it stacks with the "+4 HP" and "+1 armor" traits, and works
 * for the Brute too, which has no "+4 HP" trait (checked with the user against the book, 2026-12-06).
 */
function linkBeastOfLegend(blocks: Block[], flags: FlagList, insertId: string): void {
  const types = blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'type')
  const boost = blocks
    .flatMap((b) => (b.type === 'choice' ? b.options : []))
    .find((o) => /^They get \+4 HP and \+1 armor$/.test(plainText(o.label.en)))
  if (!types || !boost) return
  const options: string[] = []
  for (const type of types.options) {
    const traits = type.details?.find((b): b is ChoiceBlock => b.type === 'choice')
    if (traits?.options.some((o) => o.id === 'write-in')) options.push(`${traits.id}/write-in`)
    else flags.add(`Beast of Legend's "+4 HP and +1 armor": ${plainText(type.label.en)} has no write-in trait.`, undefined, insertId)
  }
  boost.alsoTicks = { options, writes: english('+4 HP, +1 armor') }
}

/** Initiates of Danu: one ready-made follower per H3 heading. */
function convertInitiates(markers: Marker[], blocks: Block[], uniqueId: UniqueId, corrections: PlaybookCorrections, flags: FlagList, insertId: string): void {
  type Follower = { name: string; lines: Marker[]; line: number }
  const followers: Follower[] = []
  for (const m of markers) {
    if (m.tag === 'H3') followers.push({ name: html(m), lines: [], line: m.line })
    else if (followers.length) followers.at(-1)!.lines.push(m)
    else if (m.tag === 'P') blocks.push({ id: uniqueId('text'), type: 'text', style: 'paragraph', text: english(html(m)) })
  }
  // "you chose 2 or 3 of the following": the boxes are one "pick 2–3" (decided 2026-12-06).
  const intro = blocks.find((b): b is TextBlock => b.type === 'text' && /\b\d or \d\b/.test(plainText(b.text.en)))
  const howMany = intro ? /\b(\d) or (\d)\b/.exec(plainText(intro.text.en)) : null
  if (!howMany) flags.add('Initiates of Danu: no "N or M" found for how many to pick.', undefined, insertId)
  const pickGroup = howMany ? { id: 'fellow-initiates', pick: Number(howMany[2]), minimumPick: Number(howMany[1]) } : undefined
  for (const follower of followers) {
    const id = slug(follower.name.split(/[,\s]/)[0])
    blocks.push({ id: uniqueId(`heading/${id}`), type: 'text', style: 'heading', text: english(follower.name) })
    // The box next to each name: "Mark those you picked and treat them as followers" (2 or 3 of them).
    blocks.push({ id: uniqueId(`${id}/picked`), type: 'checkbox', label: english(follower.name), ...(pickGroup ? { pickGroup } : {}) })
    const stats: StatsBlock = { id: uniqueId(`${id}/stats`), type: 'stats' }
    let maxHp: number | undefined
    const moves: string[] = []
    const options: string[] = []
    let pronouns: string[] = []
    let pickLine = false
    let statsAdded = false
    for (const m of follower.lines) {
      const h = html(m)
      const plain = plainText(h)
      if (m.tag === 'C' && pickLine) {
        options.push(...splitLine(m.args[0] ?? '', corrections))
      } else if (m.tag !== 'P') {
        continue
      } else if (/^<b>HP<\/b>|^<b>Damage<\/b>/.test(h)) {
        readStats(plain, stats)
        if (/Damage/.test(plain)) {
          // Adjacent bold labels may be merged ("<b>HP Damage</b>"): keep only what follows "Damage".
          const at = h.indexOf('Damage</b>')
          const damage = `<b>Damage</b>${h.slice(at + 'Damage</b>'.length)}`
          blocks.push({ id: uniqueId(`${id}/damage`), type: 'text', style: 'paragraph', text: english(damage) })
        }
      } else if (/^•/.test(plain)) {
        // "• Speak with birds Max. 6": the "Max." of the HP box landed in the move.
        const max = /\s*Max\. (\d+)\s*/.exec(h)
        if (max) maxHp = Number(max[1])
        moves.push(h.replace(/^•\s*/, '').replace(/\s*Max\. \d+\s*/, ' ').trim())
      } else if (/^<b>Instinct<\/b>/.test(h)) {
        blocks.push({ id: uniqueId(`${id}/instinct`), type: 'text', style: 'paragraph', text: english(h) })
      } else if (/^<b>Cost<\/b>/.test(h)) {
        const [cost, loyalty] = h.split(/;\s*<b>Loyalty<\/b>\s*/)
        if (moves.length) {
          blocks.push({ id: uniqueId(`${id}/moves`), type: 'text', style: 'paragraph', text: english('<b>Moves</b>') })
          moves.forEach((move) => blocks.push({ id: uniqueId(`${id}/move`), type: 'text', style: 'bullet', text: english(move) }))
          moves.length = 0
        }
        blocks.push({ id: uniqueId(`${id}/cost`), type: 'text', style: 'paragraph', text: english(cost) })
        blocks.push({ id: uniqueId(`${id}/loyalty`), type: 'track', label: english('Loyalty'), style: 'boxes', maximum: (loyalty ?? '').length || 3 })
      } else if (/^Pick 1 on each line:/.test(plain)) {
        pickLine = true
        pronouns = plain.replace(/^Pick 1 on each line:\s*/, '').split(/\s+/)
      } else {
        // The tags: "Bird-wise, innocent, magical, well-informed".
        blocks.push({ id: uniqueId(`${id}/tags`), type: 'text', style: 'paragraph', text: english(h) })
        if (!statsAdded) blocks.push(stats)
        statsAdded = true
      }
    }
    blocks.push({ id: uniqueId(`${id}/hp`), type: 'track', label: english('HP'), style: 'number', ...((maxHp ?? stats.baseHp) !== undefined ? { maximum: maxHp ?? stats.baseHp } : {}) })

    const taken = new Set<string>()
    // Options the extraction cut in two, joined again; typos fixed.
    for (const parts of corrections.joinOptions ?? []) {
      const at = options.findIndex((_, i) => parts.every((part, n) => plainText(options[i + n] ?? '') === part))
      if (at >= 0) options.splice(at, parts.length, parts.join(' '))
    }
    for (const [typo, fixed] of Object.entries(corrections.optionTypos ?? {})) {
      const at = options.findIndex((o) => plainText(o) === typo)
      if (at >= 0) options[at] = fixed
    }
    /** An option with its German where the source's German lines split differently. */
    const lineOption = (raw: string) => {
      const made = option(raw, taken)
      const de = corrections.optionGerman?.[plainText(raw)]
      return de ? { ...made, label: { ...made.label, de } } : made
    }
    // "Pick 1 on each line": the pronouns, then the lines grouped by meaning.
    const groups = corrections.lineGroups?.[id]
    const leads = corrections.lineLeads?.[id]
    const lineChoices: ChoiceBlock[] = []
    // "□ he □ she □ they □ ___": the last box is a line to write your own (Book I p. 145).
    if (pronouns.length) {
      lineChoices.push({ id: uniqueId(`${id}/pronouns`), type: 'choice', label: english('Pronouns'), pick: 1, options: [...pronouns.map((p) => option(p, taken)), { id: 'write-in', label: english('___'), blank: true }] })
    }
    const wanted = (groups ?? []).reduce<number>((sum, g) => sum + (typeof g === 'number' ? g : g.count), 0)
    if (!groups || wanted !== options.length) {
      flags.add(`${follower.name}: ${options.length} options on the "pick 1 on each line" lines, ${groups ? `but the groups add up to ${wanted}` : 'no grouping given'}; kept as one list.`, follower.line, insertId)
      if (options.length) lineChoices.push({ id: uniqueId(`${id}/line`), type: 'choice', label: english(follower.name), pick: 1, options: options.map((o) => option(o, taken)) })
    } else {
      let at = 0
      groups.forEach((group, n) => {
        const count = typeof group === 'number' ? group : group.count
        const label = leads?.[n] ?? english(typeof group === 'number' ? 'Pick 1 on each line' : group.label)
        lineChoices.push({ id: uniqueId(`${id}/line-${n + 2}`), type: 'choice', label, pick: 1, options: options.slice(at, at + count).map(lineOption) })
        at += count
      })
      if (!corrections.lineGroupsChecked) {
        flags.add(`${follower.name}: the "pick 1 on each line" options grouped by meaning as ${groups.map((g) => (typeof g === 'number' ? g : `${g.label} ${g.count}`)).join(' / ')}; check against the book.`, follower.line, insertId)
      }
    }
    blocks.push(...lineChoices)
  }
}

/**
 * The generic Followers sheet: two blank follower forms (a repeat block here: as many as needed),
 * and on the back the player's agenda, principles and rules (read like an insert).
 */
function convertFollowersSheet(text: string, file: string, corrections: PlaybookCorrections): FollowerSheetResult {
  const source = parseSource(text)
  // The form's labels, in order, from the first copy of the form.
  const formLines = source.markers.slice(0, source.markers.findIndex((m) => m.tag === 'H3'))
  const firstIcon = formLines.findIndex((m) => m.tag === 'ICON')
  const secondIcon = formLines.findIndex((m, i) => i > firstIcon && m.tag === 'ICON')
  const form = formLines.slice(firstIcon + 1, secondIcon > 0 ? secondIcon : undefined)
  // "Name HP", "Max. HP Armor", "Cost Loyalty ◇◇◇": two labels on one line ("Max. HP" is one).
  const labels = form.flatMap((m) =>
    m.tag === 'P'
      ? plainText(html(m))
          .replace('Max. HP', 'Max.HP')
          .split(/\s+(?=HP\b|Armor\b|Loyalty\b)/)
          .map((label) => label.replace('Max.HP', 'Max. HP'))
      : [],
  )
  const fields: Block[] = []
  for (const label of labels) {
    const id = slug(label)
    if (label === 'HP') fields.push({ id, type: 'track', label: english(label), style: 'number' })
    else if (label === 'Max. HP') fields.push({ id: 'max-hp', type: 'track', label: english(label), style: 'number' })
    else if (/^Loyalty/.test(label)) fields.push({ id: 'loyalty', type: 'track', label: english('Loyalty'), style: 'boxes', maximum: (/◇+/.exec(label)?.[0] ?? '◇◇◇').length })
    else if (label === 'Tags') {
      fields.push({ id: 'tags', type: 'fill-in', label: english(label) })
      // "exceptional group": two tags with a box each.
      const boxes = form.find((m) => m.tag === 'C')
      for (const tag of plainText(html(boxes)).split(/\s+/).filter(Boolean)) fields.push({ id: slug(tag), type: 'checkbox', label: english(`<i>${tag}</i>`) })
    } else fields.push({ id, type: 'fill-in', label: english(label), multiline: ['Moves', 'Gear', 'Notes'].includes(label) })
  }
  // The back of the sheet reads like an insert: headings, lists, text.
  const back = text.split(/\r?\n/)
  const firstH3 = back.findIndex((line) => line.startsWith('H3\t'))
  const result = convertInsert([...back.slice(0, 2), ...back.slice(firstH3)].join('\n'), file, corrections)
  const insert = result.entries[0]
  insert.tags = ['insert', 'follower-sheet']
  insert.source = { type: 'book', book: 'I', page: firstPage(source.markers) }
  insert.blocks.unshift({ id: 'followers', type: 'repeat', label: english('Followers'), itemLabel: english('Follower'), blocks: fields })
  return result
}
