// Turns the lines of a move (or a background option, which works like a move) into blocks.
//
// Text blocks keep the book text as printed: that's what the full view shows.
// On top of that, the converter adds rule data where it can read it cleanly:
//   trigger  the "When you …" part, for the compact view
//   roll     which stat(s) to roll
//   results  the text of each result band, for showing after a roll
//   hold     what a move lets you hold and spend (e.g. Readiness)
//   track    a move's own marks (◇◇◇◇◇)
import type { Block, HoldBlock, LocalizedText, ResultsBlock, RollBlock, StatKey, SteadingStat, TextStyle } from '../../src/core/model'
import { english, plainText } from './inline'

/** One line of a move's text. "stat-line" is a "+STR to …" line under "roll...". */
export type BodyItem = {
  kind: 'paragraph' | 'bullet' | 'question' | 'stat-line'
  html: string
  line: number
}

const statKeys: StatKey[] = ['STR', 'DEX', 'INT', 'WIS', 'CON', 'CHA']
const steadingStats: SteadingStat[] = ['Fortunes', 'Prosperity', 'Population', 'Defenses']
// "+STAT" (Struggle as One, "per Defy Danger") means any of the six.
// "+Favor" / "+Favor spent": the Thrall's track (9.2).
const statPattern = 'STR|DEX|INT|WIS|CON|CHA|STAT|nothing|Fortunes|Prosperity|Population|Defenses|Favor spent|Favor'
export const rollPattern = new RegExp(
  `\\broll\\s+(\\+(?:${statPattern})(?:\\s*(?:,|or)\\s*\\+(?:${statPattern}))*)(?!\\s+instead)`,
  'i',
)
// "On a 6- either way" (Trade & Barter: buying or selling) is one marker, the miss.
// The Blessed's Wards & Bindings prints "on 10+" without the "a" (Book I p. 107; content audit 2026-12-08).
// "In any case, they must answer truthfully" after the last band goes with every hit, like "either way" (the
// Lightbearer's All Is Illuminated, Book I p. 122; content audit, second pass).
// "(as on a 7-9)" inside a result points back to a band, it isn't one (Ring of Daagon, Book II p. 561; content audit 2026-12-08),
// and so does "the effect lasts as on a 10+" without the bracket (Shadow Magic, Book II; 9.2).
const bandPattern = /(?<!\bas\s+(?:<b>\s*)?)(?:<b>\s*)?(?<!\bas\s+)(on (?:a )?10\+|on a 7-9|on a 7–9|on a 7\+|on a 6-(?:\s+either way)?|either way|in any case)(?:\s*<\/b>)?/gi

type BandKey = 'strongHit' | 'weakHit' | 'both' | 'miss' | 'eitherWay'

function bandKey(marker: string): BandKey {
  const m = marker.toLowerCase()
  if (m.includes('10+')) return 'strongHit'
  if (m.includes('7+')) return 'both'
  if (m.includes('7')) return 'weakHit'
  if (m.includes('6-')) return 'miss'
  return 'eitherWay'
}

/** Splits text at the result markers: the part before the first marker, then one piece per marker. */
export function splitBands(html: string): { before: string; bands: { key: BandKey; html: string }[] } {
  const matches = [...html.matchAll(bandPattern)]
  if (matches.length === 0) return { before: html, bands: [] }
  const bands = matches.map((match, i) => {
    const start = match.index + match[0].length
    const end = i + 1 < matches.length ? matches[i + 1].index : html.length
    return { key: bandKey(match[1]), html: tidyBand(html.slice(start, end)) }
  })
  return { before: html.slice(0, matches[0].index), bands }
}

/** "</b>, you pull it off;" → "You pull it off". */
function tidyBand(html: string): string {
  const text = html
    .replace(/^(\s|<\/b>|[,:])+/, '')
    .replace(/[;\s]+$/, '')
    .trim()
  return balanceTags(text).replace(/^(<[bi]>)*([a-z])/, (all, _tags: string, letter: string) => all.slice(0, -1) + letter.toUpperCase())
}

type FoundRoll = { index: number; consumed: number; block: RollBlock; html: string }

/** Finds the first roll in the move. Handles "roll" at the end of one line and "+CON:" at the start of the next. */
export function findRoll(items: BodyItem[], idPrefix: string): FoundRoll | undefined {
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (item.kind !== 'paragraph') continue
    const plain = plainText(item.html)
    let combinedPlain = plain
    let combinedHtml = item.html
    let consumed = 1
    if (/\broll(\.\.\.|…)?$/i.test(plain)) {
      const next = items[i + 1]
      if (next?.kind === 'paragraph' && plainText(next.html).startsWith('+')) {
        combinedPlain = `${plain} ${plainText(next.html)}`
        combinedHtml = `${item.html} ${next.html}`
        consumed = 2
      } else if (next?.kind === 'stat-line') {
        // "roll..." followed by a list of "+STR to …" lines: any of them.
        const stats: StatKey[] = []
        let j = i + 1
        while (items[j]?.kind === 'stat-line') {
          const stat = /^\+(\w+)/.exec(plainText(items[j].html))?.[1] as StatKey | undefined
          if (stat && statKeys.includes(stat)) stats.push(stat)
          j++
        }
        return { index: i, consumed: j - i, html: item.html, block: { id: `${idPrefix}roll`, type: 'roll', stats } }
      }
    }
    const match = findOwnRoll(combinedPlain)
    if (!match) continue
    const named = [...match.stats.matchAll(new RegExp(`\\+(${statPattern})`, 'gi'))].map((m) => m[1])
    const anyStat = named.includes('STAT')
    const stats = anyStat ? [...statKeys] : named.map((s) => s.toUpperCase()).filter((s): s is StatKey => statKeys.includes(s as StatKey))
    const block: RollBlock = { id: `${idPrefix}roll`, type: 'roll', stats }
    if (named.some((s) => s.toLowerCase() === 'nothing')) block.allowNoStat = true
    const steading = steadingStats.find((s) => named.some((n) => n.toLowerCase() === s.toLowerCase()))
    if (steading) block.steadingStat = steading
    // "roll +Favor" (Dark Succor) or "spend 1-3 Favor and roll +Favor spent" (Red Wrath): the track is found later (convert.ts).
    const favor = named.find((n) => /^favor/i.test(n))
    if (favor) {
      const range = /spend (\d)\s*[-–]\s*(\d) Favor/i.exec(combinedPlain)
      block.trackStat = { label: english('Favor'), entryId: '', blockId: '', ...(/spent/i.test(favor) ? { spend: { min: Number(range?.[1] ?? 1), max: Number(range?.[2] ?? 3) } } : {}) }
    }
    // Only the part after the roll can hold results: find the same "roll" word in the markup.
    let rollAt = -1
    for (let n = 0; n <= match.wordsBefore; n++) rollAt = combinedHtml.toLowerCase().indexOf('roll', rollAt + 1)
    return { index: i, consumed, block, html: rollAt >= 0 ? combinedHtml.slice(rollAt) : combinedHtml }
  }
  return undefined
}

/**
 * The first roll in a text that is the move's own roll. Not a roll of its own:
 * "you can roll +STR instead of +CHA", "roll +DEX to Clash (instead of +STR)", "when you are about to roll +CON".
 * Returns the stat part and how many "roll" words come before it (to find it again in the markup).
 */
export function findOwnRoll(plain: string): { stats: string; wordsBefore: number } | undefined {
  const pattern = new RegExp(rollPattern.source, 'gi')
  for (const match of plain.matchAll(pattern)) {
    const before = plain.slice(0, match.index)
    const after = plain.slice(match.index + match[0].length)
    if (/about to $/i.test(before)) continue
    if (/^\s*(\(?instead\b|to [A-Z])/.test(after)) continue
    // A move's own roll is followed by ":" or by its results ("… or +nothing (your choice). On a 7-9, …").
    if (!/^\s*(\([^)]*\))?\s*:/.test(after) && !/\bon a (10\+|7-9|7–9|7\+|6-)/i.test(after)) continue
    const wordsBefore = (before.toLowerCase().match(/roll/g) ?? []).length
    return { stats: match[1], wordsBefore }
  }
  return undefined
}

/** Reads the result bands after a roll, with the lists that belong to them. */
export function readResults(items: BodyItem[], roll: FoundRoll, idPrefix: string): ResultsBlock | undefined {
  const texts: Partial<Record<Exclude<BandKey, 'both'>, string>> = {}
  const list: string[] = []
  let current: BandKey | undefined
  let listOpen = false
  /** Earlier bands that pick from the list too ("on a 10+, pick 2; on a 7-9, pick 1:"). */
  let alsoListed: Exclude<BandKey, 'both'>[] = []
  /** Bands read so far that end in "pick 2" (or "pick 1 from the list below") with no list of their own yet. */
  const pending = new Set<Exclude<BandKey, 'both'>>()
  const picks = /\b(pick|choose) (\d+|one|two|three)( from the list below)?$/i

  const append = (key: Exclude<BandKey, 'both'>, html: string) => {
    texts[key] = texts[key] ? `${texts[key]}\n${html}` : html
  }
  const addBands = (bands: { key: BandKey; html: string }[]) => {
    alsoListed = []
    for (const band of bands) {
      if (band.key === 'both') {
        append('strongHit', band.html)
        append('weakHit', band.html)
      } else append(band.key, band.html)
      current = band.key
      listOpen = band.html.endsWith(':')
      if (band.key !== 'both' && !listOpen && picks.test(plainText(band.html))) pending.add(band.key)
    }
    // "On a 10+, pick 2; on a 7-9, pick 1:" + a list (Burgle and every move like it; decided 2026-12-08,
    // OQ 92 b), also over two lines (Marshedge) or "pick 1 from the list below" (Vor Svetelik; 9.2): the
    // list goes under the 10+ too, which then reads "Also pick 2:".
    if (listOpen) {
      for (const key of pending) if (key !== current) alsoListed.push(key)
      pending.clear()
    }
  }

  addBands(splitBands(roll.html).bands)
  for (let j = roll.index + roll.consumed; j < items.length; j++) {
    const item = items[j]
    if (item.kind === 'stat-line') continue
    if (item.kind === 'paragraph') {
      const split = splitBands(item.html)
      // A sentence between the list and the miss ("Whatever you choose, the effect lasts…" then "On a 6-, …":
      // the Staff of the Lidless Orb, Book II p. 574; content audit 2026-12-08) doesn't end the results.
      if (split.bands.length === 0 && !texts.miss && !/^(When|While|If|Whenever)\b/.test(plainText(item.html))) {
        const next = items.slice(j + 1).find((later) => later.kind === 'paragraph')
        const nextSplit = next ? splitBands(next.html) : undefined
        if (nextSplit && plainText(nextSplit.before).trim() === '' && nextSplit.bands[0]?.key === 'miss') {
          listOpen = false
          continue
        }
      }
      // "Then, on a 10+, also pick 2; on a 7-9, also pick 1:" (the Fox's Burgle, Book I p. 110) goes on with the same results.
      if (split.bands.length === 0 || !/^(Then,?)?$/.test(plainText(split.before).trim())) break
      addBands(split.bands)
      continue
    }
    // A bullet or question.
    if (current && listOpen) {
      const line = `• ${item.html}`
      if (current === 'both') {
        append('strongHit', line)
        append('weakHit', line)
      } else {
        for (const key of alsoListed) {
          // The colon goes on once the first line of the list goes under it.
          if (!texts[key]?.endsWith(':') && !texts[key]?.includes('\n• ')) texts[key] = `${texts[key]}:`
          append(key, line)
        }
        append(current, line)
      }
    } else if (current) list.push(item.html)
    else break
  }

  if (!current) return undefined
  // "on a 6-, all 3 apply." before the list (Dark Succor): the miss shows the list too.
  if (list.length && texts.miss && /\ball \d+ apply\.?$/i.test(plainText(texts.miss))) {
    texts.miss = `${texts.miss.replace(/\.$/, '')}:\n${list.map((line) => `• ${line}`).join('\n')}`
  }
  const block: ResultsBlock = { id: `${idPrefix}results`, type: 'results' }
  for (const key of ['strongHit', 'weakHit', 'miss', 'eitherWay'] as const) {
    const text = texts[key]
    if (text) block[key] = english(text)
  }
  if (list.length > 0) block.list = list.map(english)
  return block
}

/** "hold 3 Readiness (or 4 if you bear a shield)": what each band gives, spent on the list after "spend … to:". */
export function readHold(items: BodyItem[], results: ResultsBlock, idPrefix: string): HoldBlock | undefined {
  const pattern = /\b[Hh]old (\d+) ([A-Z][a-z]+)(?: \(([^)]*)\))?/
  const strong = pattern.exec(plainText(results.strongHit?.en ?? ''))
  const weak = pattern.exec(plainText(results.weakHit?.en ?? ''))
  if (!strong || !weak || strong[2] !== weak[2]) return undefined
  const name = strong[2]
  const spendAt = items.findIndex((item) => item.kind === 'paragraph' && new RegExp(`spend ${name}.*to:$`, 'i').test(plainText(item.html)))
  const spendOptions: LocalizedText[] = []
  for (let j = spendAt + 1; spendAt >= 0 && j < items.length && items[j].kind === 'bullet'; j++) {
    spendOptions.push(english(items[j].html))
  }
  const hold: HoldBlock = {
    id: `${idPrefix}hold`,
    type: 'hold',
    name: english(name),
    gain: { strongHit: Number(strong[1]), weakHit: Number(weak[1]) },
    spendOptions,
  }
  const notes = [strong[3] && `10+: ${strong[3]}`, weak[3] && `7–9: ${weak[3]}`].filter(Boolean)
  if (notes.length > 0) hold.gainNote = english(notes.join('; '))
  const lost = items.find((item) => item.kind === 'paragraph' && new RegExp(`lose any ${name}`, 'i').test(plainText(item.html)))
  if (lost) hold.lostWhen = english(lost.html)
  return hold
}

/**
 * The trigger for the compact view: up to the end of the bold-italic phrase the book uses for triggers
 * ("When you <b><i>fight in melee or close quarters</i></b>"), or up to the first comma if there is none.
 */
export function triggerPhrase(html: string): string {
  const close = '</i></b>'
  const first = html.indexOf(close)
  if (first >= 0) {
    // "When you <b><i>take up a defensive stance</i></b> or <b><i>jump in to protect others</i></b>, roll": both parts.
    const limit = html.slice(first).search(/[,:]/)
    const last = html.lastIndexOf(close, limit >= 0 ? first + limit : html.length)
    return html.slice(0, last + close.length)
  }
  const comma = html.indexOf(',')
  return (comma >= 0 ? html.slice(0, comma) : html).replace(/[\s:;.]+$/, '')
}

const styleOf: Record<BodyItem['kind'], TextStyle> = {
  paragraph: 'paragraph',
  bullet: 'bullet',
  question: 'question',
  'stat-line': 'bullet',
}

/**
 * All blocks for a move's lines. idPrefix keeps block ids unique when the move sits inside
 * another entry (e.g. a background option of a playbook).
 */
export function convertMoveBody(items: BodyItem[], idPrefix = ''): Block[] {
  const blocks: Block[] = []

  const first = items.find((item) => item.kind === 'paragraph')
  if (first && /^(When|If|While)\b/.test(plainText(first.html))) {
    blocks.push({ id: `${idPrefix}trigger`, type: 'trigger', text: english(triggerPhrase(first.html)) })
  }

  items.forEach((item, index) => {
    blocks.push({ id: `${idPrefix}text-${index + 1}`, type: 'text', style: styleOf[item.kind], text: english(item.html) })
  })

  const roll = findRoll(items, idPrefix)
  if (roll) {
    blocks.push(roll.block)
    const results = readResults(items, roll, idPrefix)
    if (results) {
      blocks.push(results)
      const hold = readHold(items, results, idPrefix)
      if (hold) blocks.push(hold)
    }
  }
  return blocks
}

/**
 * Drops closing tags without an opening one and closes tags left open: a piece cut out of a line
 * ("<b>On a 7-9 when you're looking to sell</b>" → "when you're looking to sell</b>").
 */
export function balanceTags(html: string): string {
  const open: string[] = []
  const kept = html.replace(/<(\/?)([bi])>/g, (tag, closing: string, name: string) => {
    if (!closing) {
      open.push(name)
      return tag
    }
    const at = open.lastIndexOf(name)
    if (at < 0) return ''
    open.splice(at, 1)
    return tag
  })
  return kept + open.reverse().map((name) => `</${name}>`).join('')
}
