// Blanks the player writes into: wherever the book prints a line (___) inside an option or a box,
// e.g. "A shield, bearing ___'s crest", "(at level ___)", or a whole option that is only a line.
// Run over all entries once they are converted, so that no converter part can miss one.
import type { Block, ChoiceOption, Entry } from '../../src/core/model'

const line = /_{3,}/g

function mark(item: { id: string; label: { en: string }; blank?: boolean }, fallbackId: string): void {
  if (!/_{3,}/.test(item.label.en)) return
  item.label.en = item.label.en.replace(line, '___')
  item.blank = true
  // An option that is only a line has no words to make its id from.
  if (item.id === '' || item.id.endsWith('/')) item.id = `${item.id}${fallbackId}`
}

function walk(blocks: Block[]): void {
  for (const block of blocks) {
    if (block.type === 'checkbox') mark(block, 'write-in')
    if (block.type === 'repeat') walk(block.blocks)
    if (block.type === 'choice') {
      block.options.forEach((option: ChoiceOption) => {
        mark(option, 'write-in')
        if (option.details) walk(option.details)
      })
    }
  }
}

export function markBlanks(entries: Entry[]): void {
  for (const entry of entries) walk(entry.blocks)
}
