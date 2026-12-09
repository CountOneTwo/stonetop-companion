// More dice buttons (9.2, decided 2026-12-08, the user; OPEN_QUESTIONS 89 c, 94 b, 94 c):
//   - the places' local moves get a roll and result bands, like other moves (Gordin's Delve's
//     moves, Marshedge's, Vor Svetelik's portal …);
//   - a roll printed inside a list or an unlock step gets its own 🎲 on that line (the Ghost's
//     Poltergeist, the arcana of CONTENT_AUDIT finding 23), from `inlineRollSpots`;
//   - a roll "+Favor" / "+Favor spent" (the Thrall) finds its track.
// Runs before the German is added, so the new texts get their German like every other text.
import type { Block, Entry, ResultsBlock, RollBlock, TrackBlock } from '../../src/core/model'
import type { Flag } from './flags'
import { plainText } from './inline'
import { findOwnRoll, findRoll, readResults, type BodyItem } from './moveBody'

/** Where a roll printed inside a list or an unlock step stands: the block, and whether the following blocks hold its bands. */
export type InlineRollSpot = { entryId: string; blockId: string; withFollowing?: boolean }

const itemOf = (block: Block): BodyItem | undefined => {
  if (block.type === 'text' && block.style !== 'heading') return { kind: block.style === 'bullet' ? 'bullet' : block.style === 'question' ? 'question' : 'paragraph', html: block.text.en, line: 0 }
  if (block.type === 'checkbox') return { kind: 'paragraph', html: block.label.en, line: 0 }
  return undefined
}

/** "…, rolling +CON: on a 10+" and "…roll +CON." (bands in the next paragraphs) read as "roll +CON:". */
const asOwnRoll = (html: string) => html.replace(/\brolling\b/i, 'roll').replace(/(\broll\s+\+[A-Z]{3})\.\s*$/, '$1:')

/** The roll and its bands for the block at `at`, read from it (and the blocks after it); undefined if there is none. */
function rollAt(blocks: Block[], at: number, withFollowing: boolean): { roll: RollBlock; results: ResultsBlock; last: number } | undefined {
  const first = itemOf(blocks[at])
  if (!first) return undefined
  // The roll's own line reads like a paragraph, also when it is a bullet (findRoll looks at paragraphs).
  const items: BodyItem[] = [{ ...first, kind: 'paragraph', html: asOwnRoll(first.html) }]
  const indexes = [at]
  if (withFollowing) {
    for (let j = at + 1; j < blocks.length; j++) {
      const block = blocks[j]
      if (block.type === 'text' && block.style === 'heading') break
      const item = itemOf(block)
      if (!item) continue
      // The next move ("When you …") ends the bands.
      if (item.kind === 'paragraph' && /^(When|While|If|Whenever)\b/.test(plainText(item.html))) break
      items.push(item)
      indexes.push(j)
    }
  }
  const prefix = `${blocks[at].id}/`
  const found = findRoll(items, prefix)
  if (!found || found.index !== 0) return undefined
  const results = readResults(items, found, prefix)
  if (!results) return undefined
  // The button goes after the last block that belongs to the move: its bands and the list they pick from.
  let last = 0
  for (let n = 1; n < items.length; n++) {
    const plain = plainText(items[n].html)
    if (items[n].kind === 'bullet' || /^(on a|on 10|either way|in any case)/i.test(plain)) last = n
    else break
  }
  return { roll: found.block, results, last: indexes[last] }
}

/** Puts a roll and its results after the move's last block, hidden with it in a GM-only section. */
function insert(blocks: Block[], at: number, found: { roll: RollBlock; results: ResultsBlock; last: number }): void {
  const hidden = blocks[at].hidden ? { hidden: true } : {}
  blocks.splice(found.last + 1, 0, { ...found.roll, ...hidden }, { ...found.results, ...hidden })
}

/** A place's local moves: each paragraph with a move's own roll ("…, roll +CHA: on a 10+, …"). */
export function placeRolls(place: Entry): number {
  let count = 0
  for (let i = 0; i < place.blocks.length; i++) {
    const block = place.blocks[i]
    if (block.type !== 'text' || block.style !== 'paragraph' || !findOwnRoll(plainText(block.text.en))) continue
    const found = rollAt(place.blocks, i, true)
    if (!found) continue
    insert(place.blocks, i, found)
    count++
    i = found.last + 2
  }
  return count
}

/** The rolls printed inside a list or an unlock step. */
export function inlineRolls(entries: Entry[], spots: InlineRollSpot[], flags: Flag[]): void {
  for (const spot of spots) {
    const entry = entries.find((e) => e.id === spot.entryId)
    const at = entry?.blocks.findIndex((b) => b.id === spot.blockId) ?? -1
    const found = entry && at >= 0 ? rollAt(entry.blocks, at, !!spot.withFollowing) : undefined
    if (!entry || !found) {
      flags.push({ file: 'tools/converter/corrections.ts', message: `inlineRollSpots: no roll read at ${spot.entryId} ${spot.blockId}` })
      continue
    }
    insert(entry.blocks, at, found)
  }
}

/** "+Favor": the track of that name in the same insert's moves (the Thrall's Favor). */
export function resolveTrackStats(entries: Entry[], flags: Flag[]): void {
  for (const entry of entries) {
    for (const block of entry.blocks) {
      if (block.type !== 'roll' || !block.trackStat || block.trackStat.entryId) continue
      const group = entry.id.split('/').slice(0, 2).join('/')
      const owner = entries.find((e) => e.id.startsWith(`${group}/`) && e.blocks.some((b) => b.type === 'track' && b.label.en === block.trackStat!.label.en))
      const track = owner?.blocks.find((b): b is TrackBlock => b.type === 'track' && b.label.en === block.trackStat!.label.en)
      if (!owner || !track) {
        flags.push({ file: 'tools/converter/extraRolls.ts', entryId: entry.id, message: `no track "${block.trackStat.label.en}" for its roll` })
        continue
      }
      block.trackStat.entryId = owner.id
      block.trackStat.blockId = track.id
    }
  }
}

/**
 * Bands written by hand (corrections.ts bandListFixes, 9.6): each head, then the bullet lines between the
 * move's paragraph and its roll. Before the German: the heads' German is in germanByHand.json, the
 * bullets' comes from the source like any other line.
 */
export function fixBandLists(entries: Entry[], fixes: { entryId: string; resultsId: string; strongHit: string; weakHit: string }[], flags: Flag[]): void {
  for (const fix of fixes) {
    const entry = entries.find((e) => e.id === fix.entryId)
    const at = entry?.blocks.findIndex((b) => b.id === fix.resultsId) ?? -1
    const results = entry?.blocks[at]
    if (!entry || results?.type !== 'results') {
      flags.push({ file: 'tools/converter/corrections.ts', message: `bandListFixes: no results ${fix.resultsId} in ${fix.entryId}` })
      continue
    }
    const bullets: string[] = []
    for (let i = at - 2; i >= 0; i--) {
      const block = entry.blocks[i]
      if (block.type !== 'text' || block.style !== 'bullet') break
      bullets.unshift(block.text.en)
    }
    const band = (head: string) => ({ en: `${head}:\n${bullets.map((b) => `• ${b}`).join('\n')}` })
    results.strongHit = band(fix.strongHit)
    results.weakHit = band(fix.weakHit)
  }
}

/**
 * The six seasonal gains (Book I p. 518) put on Seasons Change (9.8, decided 2026-12-08): a heading and
 * one bullet each, `gain-<slug>` ("gain-population-boom"), read from the "Seasonal gains" list of the
 * GM's part of the chapter. The app applies two of them (population boom, unexpected bounty).
 */
export function addSeasonalGains(entries: Entry[], source: string): void {
  const move = entries.find((e) => e.id === 'move/seasons-change')
  if (!move) throw new Error('addSeasonalGains: no move/seasons-change')
  const lines = source.split(/\r?\n/)
  const start = lines.findIndex((l) => l === 'H3\tSeasonal gains')
  if (start < 0) throw new Error('addSeasonalGains: no "Seasonal gains" heading')
  const gains: Entry['blocks'] = []
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('P\t') && !gains.length) continue
    if (!line.startsWith('B\t')) break
    const text = line.slice(2)
    const name = /^<b>([^<:]+):<\/b>/.exec(text)?.[1]
    if (!name) throw new Error('addSeasonalGains: a gain without its name: ' + text)
    gains.push({ id: 'gain-' + name.toLowerCase().replace(/[^a-z]+/g, '-'), type: 'text', style: 'bullet', text: { en: text } })
  }
  if (gains.length !== 6) throw new Error('addSeasonalGains: expected 6 gains, found ' + gains.length)
  move.blocks.push({ id: 'gains', type: 'text', style: 'heading', text: { en: 'Seasonal gains' } }, ...gains)
}
