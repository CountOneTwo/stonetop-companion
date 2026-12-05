// Converts the moves of a rules chapter: the basic and special moves (book1/player-moves.txt),
// the expedition, homefront and follower moves.
// These chapters mix the move text with advice for the GM, so each move's end comes from
// the hand corrections (corrections.ts → basicMoveBoundaries, chapterMoves).
import type { Block, Entry, TextStyle } from '../../src/core/model'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug, titleCase } from './inline'
import { parseSource } from './markers'
import { convertMoveBody, type BodyItem } from './moveBody'

const itemKinds: Record<string, BodyItem['kind']> = { P: 'paragraph', B: 'bullet', Q: 'question', E: 'stat-line' }

export function convertBasicMoves(
  text: string,
  file: string,
  boundaries: { name: string; endsBefore: string; rollsAsText?: boolean; missContinuesWith?: string }[],
  /** The tag every move gets: basic-move, special-move, expedition-move, … */
  tag = 'basic-move',
): { entries: Entry[]; flags: Flag[] } {
  const { markers } = parseSource(text)
  const flags = new FlagList(file)
  const entries: Entry[] = []
  const nameLine = (html: string) => /^<b>([^<]+)<\/b>$/.exec(cleanInline(html))?.[1]

  for (const { name, endsBefore, rollsAsText, missContinuesWith } of boundaries) {
    const start = markers.findIndex((m) => m.tag === 'P' && nameLine(m.args[0] ?? '') === name)
    const id = `move/${slug(name)}`
    if (start < 0) {
      flags.add(`Basic move "${name}" not found.`, undefined, id)
      continue
    }
    let page: number | undefined
    for (let i = start; i >= 0 && page === undefined; i--) if (markers[i].tag === 'PAGE') page = Number(markers[i].args[0])

    const items: BodyItem[] = []
    let ended = false
    for (let i = start + 1; i < markers.length && !ended; i++) {
      const m = markers[i]
      if (m.tag === 'H2' || (m.tag === 'P' && nameLine(m.args[0] ?? ''))) {
        flags.add(`The end marker "${endsBefore}" was not found before the next heading or move.`, m.line, id)
        break
      }
      const kind = itemKinds[m.tag]
      if (!kind) continue // PAGE, PB, HR: layout only
      let html = cleanInline(m.args[0] ?? '')
      const at = html.indexOf(endsBefore)
      if (at >= 0) {
        ended = true
        html = html.slice(0, at).trim()
        if (!html) break
      } else if (plainText(html).includes(endsBefore)) {
        flags.add(`The end marker "${endsBefore}" is split by markup; the move ends before this line.`, m.line, id)
        break
      }
      // A paragraph broken off mid-sentence ("… when Seasons" / "Change.") is one paragraph.
      const previous = items.at(-1)
      if (kind === 'paragraph' && previous?.kind === 'paragraph' && !/[.!?:;)"”…]$/.test(plainText(previous.html))) {
        previous.html = cleanInline(`${previous.html} ${html}`)
      } else items.push({ kind, html, line: m.line })
    }

    const blocks = rollsAsText ? items.map((item, n) => textOnly(item, n)) : convertMoveBody(items)
    if (missContinuesWith) {
      const results = blocks.find((b) => b.type === 'results')
      const more = blocks.find((b) => b.type === 'text' && plainText(b.text.en).startsWith(missContinuesWith))
      if (results?.type === 'results' && results.miss && more?.type === 'text') results.miss = english(`${results.miss.en} ${more.text.en}`)
      else flags.add(`"${missContinuesWith}" was not found after the miss.`, undefined, id)
    }

    entries.push({
      id,
      kind: 'move',
      source: { type: 'book', book: 'I', page },
      name: english(titleCase(name)),
      tags: [tag],
      blocks,
      links: [],
    })
  }
  return { entries, flags: flags.flags }
}

/** A line kept as text only (a move with several rolls, like Seasons Change). */
function textOnly(item: BodyItem, index: number): Block {
  const style: TextStyle = item.kind === 'bullet' ? 'bullet' : item.kind === 'question' ? 'question' : 'paragraph'
  return { id: `text-${index + 1}`, type: 'text', style, text: english(item.html) }
}
