// Converts an arcanum (Book II, Appendices C and D; GEAR.md 4) into an entry, plus one entry per named move.
// Each arcanum has two sides; the second is hidden until the GM reveals it (decided 2026-12-06):
//   - minor (minor-*.txt): the unknown side (first H3: "A rusty steel blade": tags, description,
//     "to unlock it, you must…" with boxes), then the known side (second H3: its true name, tags,
//     tracks and powers; sometimes a third H3: a spirit or servant with its own stats);
//   - major (major-*.txt): the front (tags, description, its moves, MARK n boxes), then after
//     "FACE back" its mysteries (named moves, sometimes spells or servants, and Consequences).
// What is read:
//   - the first line after a heading that lists tags ("◇, <i>close</i>, <i>crude</i>") → an item block
//     (◇ in front = load);
//   - "Blaze: ◇ nil, ◇ 1d4, …", "Readiness: ◇◇◇◇", "MARK 4" → a track of boxes;
//   - "When you …" paragraphs (and the lines after them) → move text, with roll and results if it rolls;
//   - "<b>NAME</b> …" boxes and "<b>NAME</b>" lines → move entries (moves of the arcanum);
//   - the boxes under "Consequences" and the unlock steps → checkboxes.
import type { Block, Entry, EntryListBlock, StatsBlock } from '../../src/core/model'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug, titleCase } from './inline'
import { parseSource, type Marker } from './markers'
import { convertMoveBody, type BodyItem } from './moveBody'

export type ArcanumResult = { entries: Entry[]; flags: Flag[] }

const layoutOnly = new Set(['PAGE', 'FACE', 'TH', 'ICON', 'VR', 'VT', 'PB'])
const html = (m: Marker) => cleanInline(m.args[0] ?? '')
/** "<b>BURNING HATRED</b> …": a named move. */
const namedMove = /^<b>([A-Z][A-Z0-9'’ ,&!-]+)<\/b>\s*(.*)$/
/** "<b>Call Up the Dead.</b> Touch a corpse; …": a spell of the Hec'tumel Codex, read as a move. */
const namedSpell = /^<b>([A-Z][^<.]{1,40})\.<\/b>\s*(.*)$/

export function convertArcanum(text: string, file: string): ArcanumResult {
  const flags = new FlagList(file)
  const source = parseSource(text)
  const major = /\/major-/.test(file)
  const name = source.title
  const arcanumSlug = slug(name)
  const id = `arcanum/${arcanumSlug}`
  const page = Number(source.markers.find((m) => m.tag === 'PAGE')?.args[0]) || undefined
  const blocks: Block[] = []
  const moves: Entry[] = []
  const used = new Set<string>()
  const uniqueId = (base: string) => {
    let candidate = base
    for (let n = 2; used.has(candidate); n++) candidate = `${base}-${n}`
    used.add(candidate)
    return candidate
  }

  // Which side each marker is on: minor → from the second H3; major → from "FACE back".
  let headings = 0
  let hidden = false
  // State while reading.
  let group: BodyItem[] = []
  let move: { name: string; items: BodyItem[]; hidden: boolean } | undefined
  let list: EntryListBlock | undefined
  let section = ''
  let afterHeading = true
  let stats: StatsBlock | undefined
  let unlock = 0
  let consequence = 0
  let groups = 0

  const push = (block: Block) => blocks.push(hidden ? { ...block, hidden: true } : block)
  const flushGroup = () => {
    if (group.length === 0) return
    // A rule that rolls gets roll and results blocks; anything else stays text.
    if (group.some((item) => /\broll \+/i.test(plainText(item.html)))) {
      const prefix = `rule-${++groups}/`
      for (const block of convertMoveBody(group, prefix)) {
        used.add(block.id)
        push(block)
      }
    } else {
      for (const item of group) push({ id: uniqueId('text'), type: 'text', style: item.kind === 'bullet' ? 'bullet' : item.kind === 'question' ? 'question' : 'paragraph', text: english(item.html) })
    }
    group = []
  }
  const flushMove = () => {
    if (!move) return
    const moveName = titleCase(plainText(move.name))
    const moveId = `move/${arcanumSlug}/${slug(moveName)}`
    const body: Block[] = [
      // The front's moves are there for whoever holds the arcanum; the mysteries' moves are gained later.
      { id: 'taken', type: 'checkbox', label: english(moveName), ...(move.hidden ? {} : { startsChecked: true }) },
      ...convertMoveBody(move.items),
    ]
    moves.push({
      id: moveId,
      kind: 'move',
      source: { type: 'book', book: 'II', page },
      name: english(moveName),
      tags: ['arcanum-move', arcanumSlug],
      blocks: move.hidden ? body.map((b) => ({ ...b, hidden: true })) : body,
      links: [id],
    })
    if (!list) {
      list = { id: uniqueId(hidden ? 'mystery-moves' : 'moves'), type: 'entry-list', label: english(section || 'Moves'), entryIds: [] }
      push(list)
      // push() may have copied it (hidden); keep the stored one.
      list = blocks[blocks.length - 1] as EntryListBlock
    }
    list.entryIds.push(moveId)
    move = undefined
  }
  const flushAll = () => {
    flushGroup()
    flushMove()
  }

  for (const m of source.markers) {
    if (m.tag === 'FACE' && m.args[0] === 'back') {
      flushAll()
      hidden = true
      list = undefined
      continue
    }
    if (layoutOnly.has(m.tag)) continue
    const h = html(m)
    const plain = plainText(h)
    if (m.tag === 'HR') {
      // "<b>BATTERY</b> ◇", a divider, then its text (Book II p. 575): the move waits for its text.
      if (move && move.items.every((item) => /^[◇○s]*$/.test(plainText(item.html)))) continue
      flushAll()
      continue
    }
    if (m.tag === 'H3') {
      flushAll()
      headings++
      if (!major && headings === 2) hidden = true
      push({ id: uniqueId(`heading/${slug(plain)}`), type: 'text', style: 'heading', text: english(h) })
      afterHeading = true
      stats = undefined
      section = ''
      list = undefined
      continue
    }
    if (m.tag === 'H2') {
      flushAll()
      section = plain
      list = undefined
      push({ id: uniqueId(`heading/${slug(plain)}`), type: 'text', style: 'heading', text: english(h) })
      continue
    }
    if (m.tag === 'MARK') {
      flushAll()
      push({ id: uniqueId('marks'), type: 'track', label: english('Marks'), style: 'boxes', maximum: Number(m.args[0]) || undefined })
      continue
    }
    // Form labels and page captions that the extraction kept as text.
    if (m.tag === 'P' && /^(front|back|HP|Starts at \d+)$/.test(plain)) continue
    if (m.tag === 'C' || m.tag === 'C2') {
      flushGroup()
      const named = namedMove.exec(h) ?? namedSpell.exec(h)
      if (named && section !== 'Consequences') {
        if (move && move.items.length === 0) {
          // "<b>MASTERED WORDS</b>" on its own, then the Words, each with its own box (Book II p. 569):
          // a heading over the moves that follow, not a move itself.
          push({ id: uniqueId(`heading/${slug(plainText(move.name))}`), type: 'text', style: 'heading', text: english(titleCase(plainText(move.name))) })
          move = undefined
          list = undefined
        }
        flushMove()
        move = { name: named[1], items: named[2] ? [{ kind: 'paragraph', html: named[2], line: m.line }] : [], hidden }
        continue
      }
      flushMove()
      if (section === 'Consequences') {
        push({ id: uniqueId(`consequence-${++consequence}`), type: 'checkbox', label: english(h) })
      } else if (!hidden) {
        // "… restore the blade, which requires …": one step to unlock the arcanum (a major's front: a task).
        push({ id: uniqueId(`${major ? 'task' : 'unlock'}-${++unlock}`), type: 'checkbox', label: english(h.replace(/^…\s*/, '')) })
      } else {
        // "◇ fresh, ◇ fading, ◇ bare A few feet long, …": boxes, then the description.
        const states = /^((?:◇\s*[\w-]+,?\s*)+?)\s+([A-Z].*)$/.exec(h)
        if (states) {
          const words = states[1].replace(/◇/g, '').replace(/\s+/g, ' ').trim().replace(/,$/, '')
          push({ id: uniqueId('state'), type: 'track', label: english(words), style: 'boxes', maximum: (states[1].match(/◇/g) ?? []).length })
          push({ id: uniqueId('text'), type: 'text', style: 'paragraph', text: english(states[2]) })
        } else {
          push({ id: uniqueId(`box-${slug(plain).slice(0, 30)}`), type: 'checkbox', label: english(h) })
        }
      }
      continue
    }
    const namedLine = m.tag === 'P' ? namedMove.exec(h) : null
    if (namedLine && (namedLine[2] === '' || /^[A-Z][a-z ]+\s*◇+$/.test(plainText(namedLine[2])))) {
      // "<b>INFLAME</b>" on its own line: a move, its text follows.
      // "<b>CAST A CODEX SPELL</b> Casting penalty ◇◇◇◇◇": the same, with the boxes it uses.
      flushAll()
      const boxes = /^([A-Z][a-z ]+?)\s*(◇+)$/.exec(plainText(namedLine[2]))
      if (boxes) push({ id: uniqueId(slug(boxes[1])), type: 'track', label: english(boxes[1]), style: 'boxes', maximum: boxes[2].length })
      move = { name: namedLine[1], items: [], hidden }
      continue
    }
    const spellLine = m.tag === 'P' ? namedSpell.exec(h) : null
    if (spellLine && spellLine[2]) {
      // "<b>Call the Pale Lizard.</b> Cast this spell at night. …": a spell, read as a move.
      flushAll()
      move = { name: spellLine[1], items: [{ kind: 'paragraph', html: spellLine[2], line: m.line }], hidden }
      continue
    }
    const kind: BodyItem['kind'] = m.tag === 'B' ? 'bullet' : m.tag === 'Q' ? 'question' : 'paragraph'
    if (!['P', 'B', 'Q', 'E'].includes(m.tag)) {
      flags.add(`Unknown marker "${m.tag}" kept as text.`, m.line, id)
    }
    if (move) {
      move.items.push({ kind, html: h, line: m.line })
      continue
    }
    // The tags right after a heading: "◇, <i>close</i>, <i>crude</i>" / "<i>magical</i>, <i>fragile</i>".
    // Only the arcanum's own sides carry its tags as an item (a minor's first two headings, a major's
    // front); a spirit's or servant's tags ("<i>Construct, spirit, durable</i>") stay text.
    const wasAfterHeading = afterHeading && (major ? !hidden && headings === 0 : headings <= 2)
    afterHeading = false
    // "◇ if stowed; <i>magical</i> This stiff, leathery mask …": the tags, glued to the description.
    const glued = wasAfterHeading && m.tag === 'P' ? /^(◇.*?<\/i>)\s+([A-Z].*)$/.exec(h) : null
    if (glued && plainText(glued[1]).length < 60) {
      push({ id: uniqueId('item'), type: 'item', load: (/^◇+/.exec(glued[1])?.[0] ?? '').length, details: english(glued[1].replace(/^◇+\s*/, '')) })
      push({ id: uniqueId('text'), type: 'text', style: 'paragraph', text: english(glued[2]) })
      continue
    }
    if (wasAfterHeading && m.tag === 'P' && plain.length < 90 && !/[.!?]$/.test(plain) && (/^◇/.test(plain) || /^<i>/.test(h)) && !/^When\b/.test(plain)) {
      const load = (/^◇+/.exec(plain)?.[0] ?? '').length
      const details = h
        .replace(/^◇+\s*/, '')
        .replace(/<b>\s*,\s*<\/b>/g, ',')
        .replace(/^(<i>)?\s*,\s*/, '$1')
        .trim()
      push({ id: uniqueId('item'), type: 'item', load, ...(details ? { details: english(details) } : {}) })
      continue
    }
    // "Readiness: ◇◇◇◇", "Preparation ◇◇◇", "Blaze: ◇ nil, ◇ 1d4, …".
    const track = m.tag === 'P' ? /^([A-Z][A-Za-z'’ ]{1,30}?):?\s+(◇.*)$/.exec(plain) : null
    if (track && plain.length < 90) {
      flushGroup()
      push({ id: uniqueId(slug(track[1])), type: 'track', label: english(track[1]), style: 'boxes', maximum: (track[2].match(/◇/g) ?? []).length })
      if (/[a-z0-9]/i.test(track[2].replace(/◇/g, ''))) push({ id: uniqueId('text'), type: 'text', style: 'paragraph', text: english(h) })
      continue
    }
    // A spirit's or servant's numbers: "<b>HP</b> 13; <b>Armor</b> 3 (metal)", "<b>Damage</b> pummel 1d8".
    if (m.tag === 'P' && /^<b>(HP|Damage)<\/b>/.test(h)) {
      flushGroup()
      if (!stats) {
        stats = { id: uniqueId('stats'), type: 'stats' }
        push(stats)
        stats = blocks[blocks.length - 1] as StatsBlock
      }
      const hp = /\bHP (\d+)/.exec(plain)
      const armor = /\bArmor (\d+)/.exec(plain)
      const damage = /\bDamage\b[^;]*?\b(\d*d\d+(?:[+-]\d+)?)/.exec(plain)
      if (hp) stats.baseHp = Number(hp[1])
      if (armor) stats.armor = Number(armor[1])
      if (damage) stats.damageDie = damage[1]
      push({ id: uniqueId('text'), type: 'text', style: 'paragraph', text: english(h) })
      continue
    }
    // Rules: "When you …" starts one; its results and lists belong to it.
    const startsRule = kind === 'paragraph' && /^(When|While|If|Whenever)\b/.test(plain)
    // A rolling rule also keeps a plain sentence after its list, so a miss printed after it is still its own
    // ("Whatever you choose, …" then "On a 6-, …"; content audit 2026-12-08).
    const rolls = group.some((item) => /\broll \+/i.test(plainText(item.html)))
    const continuesRule =
      group.length > 0 &&
      // A sentence the source broke over lines ("When you spend supplies (Value 2) and a full" / "season a-crafting…").
      (kind !== 'paragraph' || /^(on a|On a|<b>on a)/.test(plain) || !/[.!?:)"”]$/.test(plainText(group[group.length - 1].html).trim()) || /^<b>[Oo]n a/.test(h) || /:$/.test(plainText(group[group.length - 1].html)) || (rolls && !startsRule && !group.some((item) => /^(<b>)?[Oo]n a 6-/.test(item.html))))
    if (startsRule || !continuesRule) flushGroup()
    group.push({ kind, html: h, line: m.line })
    if (!startsRule && !continuesRule && kind === 'paragraph') flushGroup()
  }
  flushAll()

  const arcanum: Entry = {
    id,
    kind: 'arcanum',
    source: { type: 'book', book: 'II', page },
    name: english(name),
    tags: [major ? 'major-arcanum' : 'minor-arcanum'],
    blocks,
    links: moves.map((e) => e.id),
  }
  if (!blocks.some((b) => b.hidden)) flags.add('No hidden side found.', undefined, id)
  return { entries: [arcanum, ...moves], flags: flags.flags }
}
