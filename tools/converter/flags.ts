// Review flags: spots where the converter isn't sure, listed on the preview page for a human to check.

export type Flag = {
  /** Source file, e.g. "book1/the-heavy.txt". */
  file: string
  line?: number
  /** The entry the spot belongs to, if any. */
  entryId?: string
  message: string
}

export class FlagList {
  readonly flags: Flag[] = []
  constructor(private readonly file: string) {}

  add(message: string, line?: number, entryId?: string): void {
    this.flags.push({ file: this.file, line, entryId, message })
  }
}
