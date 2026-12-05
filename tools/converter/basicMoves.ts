// Converts the basic moves from book1/player-moves.txt.
// That chapter mixes the move text with advice for the GM, so each move's end comes from
// the hand corrections (corrections.ts → basicMoveBoundaries).
import type { Entry } from '../../src/core/model'
import { FlagList, type Flag } from './flags'
import { cleanInline, english, plainText, slug, titleCase } from './inline'
import { parseSource } from './markers'
import { convertMoveBody, type BodyItem } from './moveBody'

const itemKinds: Record<string, BodyItem['kind']> = { P: 'paragraph', B: 'bullet', Q: 'question', E: 'stat-line' }

export function convertBasicMoves(
  text: string,
  file: string,
  boundaries: { name: string; endsBefore: string }[],
): { entries: Entry[]; flags: Flag[] } {
  const { markers } = parseSource(text)
  const flags = new FlagList(file)
  const entries: Entry[] = []
  const nameLine = (html: string) => /^<b>([^<]+)<\/b>$/.exec(cleanInline(html))?.[1]

  for (const { name, endsBefore } of boundaries) {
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
      items.push({ kind, html, line: m.line })
    }

    entries.push({
      id,
      kind: 'move',
      source: { type: 'book', book: 'I', page },
      name: english(titleCase(name)),
      tags: ['basic-move'],
      blocks: convertMoveBody(items),
      links: [],
    })
  }
  return { entries, flags: flags.flags }
}
