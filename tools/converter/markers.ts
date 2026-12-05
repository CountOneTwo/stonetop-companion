// Reads a source file: one marker per line, "TAG<tab>payload" (see source/SOURCE.md).
// Lines starting with "#" are comments; the first one holds the title ("# The Heavy · Book I, pp. 113–116").

export type Marker = {
  tag: string
  /** The payload, split at tabs, with escapes resolved. */
  args: string[]
  /** Line number in the source file, for review flags. */
  line: number
}

export type SourceFile = {
  /** From the first comment line, e.g. "The Heavy". */
  title: string
  markers: Marker[]
}

/** Resolves the source's escapes: \\ \t \n and \< (a literal "<", kept as &lt; so it can't look like markup). */
export function unescapeText(text: string): string {
  return text.replace(/\\(\\|t|n|<)/g, (_, c: string) =>
    c === 't' ? '\t' : c === 'n' ? '\n' : c === '<' ? '&lt;' : '\\',
  )
}

export function parseSource(text: string): SourceFile {
  const lines = text.split(/\r?\n/)
  const title = (lines[0] ?? '').replace(/^#\s*/, '').split('·')[0].trim()
  const markers: Marker[] = []
  lines.forEach((raw, index) => {
    if (raw.trim() === '' || raw.startsWith('#')) return
    const [tag, ...args] = raw.split('\t')
    markers.push({ tag, args: args.map(unescapeText), line: index + 1 })
  })
  return { title, markers }
}
