// Converts an insert (e.g. book1/ghost.txt) into entries: the insert itself, plus one entry per move.
// An insert is laid out like a playbook (choices, text, moves), with a few differences in the source
// that are smoothed out here before the playbook converter reads it:
//   - sections are H3 headings (and "Ghost. Consequences" on the back), not H2;
//   - the moves you get are "• <b>NAME</b> …" paragraphs, not boxes;
//   - a line to write on is a paragraph ending with ":" right before the next heading;
//   - an insert without headings (Invocations) is one list of moves, named after the insert.
import type { PlaybookCorrections } from './corrections'
import { slug } from './inline'
import { convertPlaybook, type PlaybookResult } from './playbook'

/** The source lines, prepared so that the playbook converter can read them. */
export function prepareInsert(text: string, title: string, splitOptionLines: Record<string, string[]> = {}, writeInAfter: string[] = []): string {
  const lines = text.split(/\r?\n/).flatMap((line) => {
    const option = /^C\t(.*)$/.exec(line)?.[1]
    const parts = option !== undefined && splitOptionLines[option]
    const own = parts ? parts.map((part) => `C\t${part}`) : [line]
    // "Shock/terrify/horrify others" and then a line to write in (shown as a divider in the source).
    return option !== undefined && writeInAfter.includes(option) ? [...own, 'C\t___'] : own
  })
  // The sheet's title is glued in front of its first line ("Invocations Lightbearer, you start knowing 2 …").
  const first = lines.findIndex((line) => /^P\t/.test(line))
  if (first >= 0 && lines[first].startsWith(`P\t${title} `)) lines[first] = `P\t${lines[first].slice(title.length + 3)}`
  const isHeading = (line: string | undefined) => line !== undefined && /^H[23]\t/.test(line)
  const next = (i: number) => lines.slice(i + 1).find((line) => !/^(HR|PB|PAGE)\t?/.test(line))
  const out = lines.map((line, i) => {
    if (/^H[23]\t/.test(line)) {
      // "Ghost. Consequences" → "Consequences".
      return `H2\t${line.slice(3).replace(/^.*\.\s+(Consequences)$/, '$1')}`
    }
    // "• <b>UNLIVING</b> You do not breathe." → a move you get: a box printed ticked.
    const given = /^P\t•\s*(<b>[^<]*[A-Z][^<]*<\/b>.*)$/.exec(line)
    if (given) return `CX\t${given[1]}`
    // "Name your master here, along with any titles that you know:" → a line to write on.
    if (/^P\t.*:$/.test(line) && (isHeading(next(i)) || next(i) === undefined)) return `WRITE\t${line.slice(2)}`
    return line
  })
  // No headings at all (Invocations): the whole list is one section, named after the insert.
  if (!out.some(isHeading)) {
    const first = out.findIndex((line) => /^C\t/.test(line))
    if (first >= 0) out.splice(first, 0, `H2\t${title}`)
  }
  return out.join('\n')
}

export function convertInsert(
  text: string,
  file: string,
  corrections: PlaybookCorrections = {},
  otherMoves: Map<string, string> = new Map(),
): PlaybookResult {
  const title = /^#\s*([^·\n]+?)\s*·/m.exec(text)?.[1] ?? file
  const result = convertPlaybook(prepareInsert(text, title, corrections.splitOptionLines, corrections.writeInAfter), file, corrections, otherMoves, 'insert')
  if (corrections.splitOptionLines && !corrections.splitOptionLinesChecked) {
    for (const [line, parts] of Object.entries(corrections.splitOptionLines)) {
      result.flags.push({ file, entryId: `insert/${slug(title)}`, message: `The line "${line}" was split into ${parts.length} options (${parts.join(' / ')}); check against the book.` })
    }
  }
  return result
}
