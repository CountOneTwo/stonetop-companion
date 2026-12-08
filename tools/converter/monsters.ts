// Converts the monsters of a Book II chapter (decided 2026-12-06, CONTENT.md 5): one entry per monster,
// tagged with its region (the chapter) and its type (the icon the book prints next to it).
// A monster in the source looks like this (Book I p. 390 explains the format):
//   ICON   icons/fae.svg                      → its type (the icon itself is not used)
//   H3     Auntie Sallow                      → its name (sometimes split over two H3s; sometimes missing)
//   P      <i>Solitary</i>, <i>large</i>, …   → its tags (sometimes over two lines)
//   P      <b>HP</b> 16; <b>Armor</b> 4 (…)   → stats; the HP, Armor, Damage, Special qualities and
//   P      <b>Damage</b> …                       Instinct lines are sometimes glued together or broken
//   P      <b>Instinct</b> to …                  in two, so they are joined and split again at the labels
//   P      • Disperse into an eclipse of moths → its moves
//   P      She appears out of the shadows, …   → description and lore, up to the next HR, ICON or heading
import type { Block, DamageRoll, Entry, StatsBlock } from '../../src/core/model'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug } from './inline'
import { parseSource, type Marker } from './markers'
import { convertMoveBody, type BodyItem } from './moveBody'

export type MonsterResult = { region: string; entries: Entry[]; flags: Flag[] }

/** Corrections for monsters the source can't name or type on its own (checked in the book). */
export type MonsterCorrections = {
  /** Names for stat blocks printed without an H3 in the source, in order of appearance. */
  names?: string[]
  /** Types for monsters without an icon in the source, by name. */
  types?: Record<string, string>
  /** Monsters printed without an instinct, or without moves (checked in the book), by name. */
  noInstinct?: string[]
  noMoves?: string[]
  /** Text where a source line runs on into the next one (a move into the description): the line is split before it. */
  splitLinesBefore?: string[]
}

/**
 * The source's icon files → the book's 13 monster types (Book I p. 392: human individual, human group,
 * natural/beast, spirit, construct, spirit/construct, Fae, undead, corrupted/Fomoraij, Maker, emanation,
 * Thing Below, unknown origin). The file names don't match the book; each was checked against the
 * printed icons (2026-12-06): "beast-large" is the Maker eye (Ferocedes p. 347, Draventao p. 170),
 * "primordial" the spirit/construct (Gingkara p. 326), "hunter" the question mark (Pale Hunter p. 294).
 * "aberration" stands for two icons: see `typeOf`. Other icons (treasure, danger, seasons, …) are not monsters.
 */
const monsterTypes: Record<string, string> = {
  person: 'human-individual', people: 'human-group', beast: 'beast', spirit: 'spirit', construct: 'construct',
  primordial: 'spirit-construct', fae: 'fae', undead: 'undead', aberration: 'corrupted', 'beast-large': 'maker',
  sea: 'thing-below', hunter: 'unknown-origin',
}
/**
 * "aberration" is the tree (corrupted/Fomoraij, p. 142) or the waves (emanation, p. 437): the emanations are tagged so.
 * A monster tagged "either corrupted or emanation" (the Servants of Daagon, p. 56) gets both types (decided 2026-12-06).
 */
function typesOf(icon: string, tags: string): string[] {
  const words = plainText(tags)
  if (icon === 'aberration' && /\beither corrupted or emanation\b/i.test(words)) return ['corrupted', 'emanation']
  if (icon === 'aberration' && /\bemanation\b/i.test(words)) return ['emanation']
  return monsterTypes[icon] ? [monsterTypes[icon]] : []
}
/** Icons the book also puts on hazards with HP (the Lightning sconce): not monsters. */
const notMonsters = new Set(['danger'])
/** "Instinct", or one of several named ones: "<b>Stalwart instinct</b>", "<b>Empty Sky instinct</b>". */
const instinctLabel = "(?:[A-Z][\\w'’-]*\\s)*[Ii]nstinct"
const labels = new RegExp(`<b>(HP|Armor|Damage|Special [Qq]ualit(?:y|ies)|${instinctLabel})\\b\\s*([^<]*)<\\/b>`, 'g')
/** A line that starts another instinct, with its own moves after it. */
const instinctLine = new RegExp(`^<b>(${instinctLabel})<\\/b>\\s*(.*)$`)
const html = (m: Marker) => cleanInline(m.args[0] ?? '')

/** "bite or maul d12+5 (close, hand, reach, 1 piercing) or …" → the damage rolls (rule data, CONTENT.md 5). */
export function readDamage(text: string): DamageRoll[] {
  const rolls: DamageRoll[] = []
  const pattern = /([^;()]*?)\b(\d*d\d+)(?:\s*([+-]\s*\d+))?(?:\s*\b(?:w\/|with)\s*(advantage|disadvantage))?\s*(?:\(([^)]*)\))?/g
  for (const m of plainText(text).matchAll(pattern)) {
    const label = m[1].replace(/^\s*(?:,|or\b|and\b)\s*/i, '').replace(/^\s*(?:,|or\b)\s*/i, '').trim()
    const roll: DamageRoll = { dice: m[2], tags: [] }
    if (label) roll.label = english(label)
    if (m[3]) roll.bonus = Number(m[3].replace(/\s/g, ''))
    if (m[4]) roll.advantage = m[4] as DamageRoll['advantage']
    for (const tag of (m[5] ?? '').split(',').map((t) => t.trim()).filter(Boolean)) {
      const piercing = /^(\d+) piercing$/.exec(tag)
      if (piercing) roll.piercing = Number(piercing[1])
      // "icy touch d6 (hand, disadvantage, ignores armor)": advantage written among the tags.
      else if (tag === 'advantage' || tag === 'disadvantage') roll.advantage = tag
      else roll.tags.push(tag)
    }
    rolls.push(roll)
  }
  return rolls
}

export function convertMonsters(text: string, file: string, corrections: MonsterCorrections = {}): MonsterResult {
  const flags = new FlagList(file)
  const source = parseSource(text)
  const region = source.title
  const regionSlug = slug(region)
  const markers = source.markers.filter((m) => m.tag !== 'PB').flatMap((m): Marker[] => {
    const html = m.args[0] ?? ''
    const at = (corrections.splitLinesBefore ?? []).map((text) => html.indexOf(text)).find((i) => i > 0)
    return at ? [{ ...m, args: [html.slice(0, at).trim(), ...m.args.slice(1)] }, { ...m, args: [html.slice(at).trim(), ...m.args.slice(1)] }] : [m]
  })
  const entries: Entry[] = []
  const unnamed = [...(corrections.names ?? [])]
  let page: number | undefined

  for (let i = 0; i < markers.length; i++) {
    const m = markers[i]
    if (m.tag === 'PAGE') page = Number(m.args[0]) || page
    if (m.tag !== 'P' || !/^<b>HP<\/b>/.test(html(m))) continue
    // The page the stat block is on (reading the description may go on to the next page).
    const monsterPage = page

    // Walk back: tag lines, then the name (one or two H3s) and the icon.
    let t = i - 1
    while (t >= 0 && markers[t].tag === 'PAGE') t--
    const tagLines: string[] = []
    while (t >= 0 && markers[t].tag === 'P' && /^(<i>|[a-z])/.test(html(markers[t]))) tagLines.unshift(html(markers[t--]))
    if (tagLines.length === 0) continue // not a monster's stat block (e.g. an animal in a trade list)
    if (markers[t]?.tag !== 'H3' && markers[t]?.tag !== 'ICON') continue // not a monster's own stat block (Upland horse, a follower for trade)
    const names: string[] = []
    while (t >= 0 && markers[t].tag === 'H3') names.unshift(plainText(markers[t--].args.at(-1) ?? ''))
    const icon = markers[t]?.tag === 'ICON' ? /icons\/([\w-]+)\.svg/.exec(markers[t].args[0] ?? '')?.[1] : undefined
    if (icon && notMonsters.has(icon)) continue
    let name = names.join(' ')
    if (!name) {
      name = unnamed.shift() ?? ''
      if (!name) {
        flags.add('a monster without a name: add it to the corrections (monsters.names)', m.line)
        continue
      }
    }
    const id = `monster/${slug(name)}`
    const fixedType = corrections.types?.[name]
    const types = icon ? typesOf(icon, tagLines.join(' ')) : fixedType ? [fixedType] : []
    if (!types.length) flags.add(icon ? `unknown monster icon "${icon}"` : 'no icon, so no type: add it to the corrections (monsters.types)', m.line, id)

    // The stat lines up to the first move, joined and split again at the labels.
    let k = i
    const statLines: string[] = []
    while (k < markers.length && (markers[k].tag === 'P' || markers[k].tag === 'PAGE') && !/^•/.test(html(markers[k]))) {
      if (markers[k].tag === 'P') {
        const line = html(markers[k])
        // A stat line starts with a label, or goes on from the line before (it ended without one).
        // A short line without a full stop is the end of a broken line ("…cleanse the world of the | Howling Curse").
        const goesOn = /[,(;]$/.test(statLines[statLines.length - 1] ?? '') || /^[a-z(]/.test(plainText(line)) || (plainText(line).length < 30 && !/\.$/.test(plainText(line)) && !/^\d*d\d+ /.test(plainText(line)))
        if (statLines.length && !/^<b>/.test(line) && !goesOn) break
        statLines.push(line)
      }
      k++
    }
    const joined = statLines.join(' ')
    const parts: { label: string; value: string }[] = []
    const found = [...joined.matchAll(labels)]
    found.forEach((f, n) => {
      const end = n + 1 < found.length ? found[n + 1].index : joined.length
      const rest = joined.slice(f.index + f[0].length, end).trim().replace(/[;,]$/, '').trim()
      // "<b>Special qualities Fae nature</b> (page 98)": the bold went on past the label.
      const value = f[2].trim() ? `<b>${f[2].trim()}</b> ${rest}`.trim() : rest
      parts.push({ label: f[1].replace(/^Special Q/, 'Special q'), value })
    })
    const part = (label: RegExp) => parts.find((p) => label.test(p.label))?.value
    const hp = part(/^HP$/)
    const armor = part(/^Armor$/)
    const damage = part(/^Damage$/)
    const special = part(/^Special/)
    const instinctPart = parts.find((p) => /instinct$/i.test(p.label))
    if (!hp || !damage) flags.add('HP or Damage missing', m.line, id)

    const blocks: Block[] = []
    const text = (blockId: string, value: string, style: 'paragraph' | 'bullet' = 'paragraph') => blocks.push({ id: blockId, type: 'text', style, text: english(value) })
    const tagsHtml = tagLines.join(' ')
    text('tags', tagsHtml)
    const stats: StatsBlock = { id: 'stats', type: 'stats' }
    if (hp && /^\d+$/.test(plainText(hp))) stats.baseHp = Number(plainText(hp))
    const armorValue = armor && /^(\d+)/.exec(plainText(armor))
    if (armorValue) stats.armor = Number(armorValue[1])
    if (damage) {
      stats.damage = readDamage(damage)
      if (stats.damage.length) stats.damageDie = `${stats.damage[0].dice}${stats.damage[0].bonus ? (stats.damage[0].bonus > 0 ? '+' : '') + stats.damage[0].bonus : ''}`
    }
    blocks.push(stats)
    text('hp-armor', [hp && `<b>HP</b> ${hp}`, armor && `<b>Armor</b> ${armor}`].filter(Boolean).join('; '))
    if (damage) text('damage', `<b>Damage</b> ${damage}`)
    // "Special quality" or "Special qualities", as printed (Crinwin, Book II p. 61; content audit 2026-12-08).
    const specialLabel = parts.find((p) => /^Special/.test(p.label))?.label ?? 'Special qualities'
    if (special) text('special-qualities', `<b>${specialLabel}</b> ${special}`)
    let instincts = 0
    if (instinctPart) text(`instinct`, `<b>${instinctPart.label}</b> ${instinctPart.value}`), instincts++

    // The moves: "• …" lines (a line going on in lower case belongs to the move before). Another
    // instinct ("<b>Ambitious instinct</b> to …") can follow, with its own moves.
    const moves: { html: string; instinct?: string }[] = []
    while (k < markers.length) {
      const line = markers[k].tag === 'P' ? html(markers[k]) : ''
      const another = instinctLine.exec(line)
      if (markers[k].tag === 'PAGE') k++
      else if (/^•/.test(line)) moves.push({ html: line.replace(/^•\s*/, '') }), k++
      else if (moves.length && another) moves.push({ html: '', instinct: `<b>${another[1]}</b> ${another[2]}` }), k++
      else if (moves.length && /^[a-z]/.test(plainText(line))) moves[moves.length - 1].html += ` ${line}`, k++
      else break
    }
    // Wee folk: the general moves first, then instincts to pick from, each with its own moves.
    if (!instinctPart && !moves.some((mv) => mv.instinct) && !corrections.noInstinct?.includes(name)) flags.add('no instinct found', m.line, id)
    if (moves.length === 0 && !corrections.noMoves?.includes(name)) flags.add('no monster moves found', m.line, id)
    const moveIds = new Set<string>()
    for (const move of moves) {
      if (move.instinct) {
        text(`instinct-${++instincts}`, move.instinct)
        continue
      }
      let moveId = `move/${slug(move.html).split('-').slice(0, 6).join('-')}`
      for (let n = 2; moveIds.has(moveId); n++) moveId = `${moveId.replace(/-\d+$/, '')}-${n}`
      moveIds.add(moveId)
      text(moveId, move.html, 'bullet')
    }

    // Description and lore: up to the next monster, separator or heading.
    const items: BodyItem[] = []
    for (; k < markers.length; k++) {
      const next = markers[k]
      if (next.tag === 'PAGE') {
        page = Number(next.args[0]) || page
        continue
      }
      // A table after a separator ("1d12 purpose", then "1 To seek out and destroy", …) still belongs to the monster.
      if (next.tag === 'HR' && markers[k + 1]?.tag === 'P' && /^\d+(-\d+)? /.test(plainText(html(markers[k + 1])))) continue
      if (next.tag !== 'P' && next.tag !== 'B') break
      if (/^<b>HP<\/b>/.test(html(next))) break
      // The next monster's tag line, when it has no heading (Hillfolk rider).
      if (markers[k + 1] && /^<b>HP<\/b>/.test(html(markers[k + 1]))) break
      const line = html(next)
      const last = items[items.length - 1]
      // A paragraph broken by a page or column ("…or murder them in their s|leep", "…For example: Qreni…;
      // | Xezaltran the Inevitable"): joined again. Table rows ("1d12 purpose", "3-4 To capture") stay apart.
      // Lists ("• Hesitate", "> Regenerate wounds") and short lines (titles) are never broken-off paragraphs.
      // Nor is a line starting with a word in capitals ("INSTINCT to escape" in a worked example).
      const listOrTable = (s: string) => /^([\d•>]|[A-Z]{4,}\b)/.test(plainText(s))
      const brokenOff = last?.kind === 'paragraph' && plainText(last.html).length >= 60 && !/[.!?:"”’)]$/.test(plainText(last.html)) && !listOrTable(last.html) && !listOrTable(line)
      if (last?.kind === 'paragraph' && next.tag === 'P' && (/^[a-z]/.test(plainText(line)) || brokenOff)) {
        last.html = `${last.html} ${line}`
        continue
      }
      items.push({ kind: next.tag === 'B' ? 'bullet' : 'paragraph', html: line, line: next.line })
    }
    i = k - 1
    // A player move printed with the monster ("When you spend time with the glasbren, roll +CHA: …"):
    // the "When" paragraph and the list and result lines after it are read like any move.
    let paragraphs = 0
    let rules = 0
    for (let n = 0; n < items.length; n++) {
      const item = items[n]
      if (item.kind === 'paragraph' && /^(When|If)\b/.test(plainText(item.html))) {
        const group = [item]
        while (items[n + 1] && (items[n + 1].kind === 'bullet' || /^(On a|on a|Either way|Otherwise|Then)\b/.test(plainText(items[n + 1].html)))) group.push(items[++n])
        if (group.some((g) => /\broll \+/i.test(plainText(g.html)))) {
          blocks.push(...convertMoveBody(group, `rule-${++rules}/`))
          continue
        }
        n -= group.length - 1
      }
      text(paragraphs ? `text-${paragraphs + 1}` : 'text', item.html, item.kind === 'bullet' ? 'bullet' : 'paragraph')
      paragraphs++
    }

    const monsterTags = plainText(tagsHtml).split(/[,;]/).map((s) => s.trim()).filter((s) => /^[A-Za-z-]+$/.test(s)).map((s) => s.toLowerCase())
    entries.push({
      id,
      kind: 'monster',
      source: { type: 'book', book: 'II', page: monsterPage },
      name: english(name),
      tags: ['monster', `region/${regionSlug}`, ...types.map((type) => `type/${type}`), ...monsterTags],
      blocks,
      links: [],
    })
  }
  if (unnamed.length) flags.add(`${unnamed.length} name(s) in the corrections not used`)
  return { region, entries, flags: flags.flags }
}
