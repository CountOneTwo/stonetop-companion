// Blanks the player writes into: wherever the book prints a line (___) inside an option or a box,
// e.g. "A shield, bearing ___'s crest", "(at level ___)", or a whole option that is only a line.
// Run over all entries once they are converted, so that no converter part can miss one.
// Also where the book asks you to name something that stays (decided 2026-12-06), though it prints
// no line: "Name the person or persons who must pay." (the ghost's and revenant's Terrible Purpose)
// becomes a field to write in; an arcanum's box that has you name or learn a name gets a line.
// A "Name a foe…" inside a move is for one use only and gets none.
import type { Block, ChoiceOption, Entry } from '../../src/core/model'

/** An instruction to name something that stays: a whole short sentence. */
const nameSentence = /^Name the [^.<]+\.$/
/** Arcanum boxes (keyed "entry id#block id") whose name, once given or learned, is worth writing down. */
const namedBoxes = new Set([
  'arcanum/storm-markings#consequence-3',
  'arcanum/flying-cloak#unlock-1',
  'arcanum/hand-of-aals-sannan#unlock-1',
  'arcanum/little-friend#unlock-4',
  'arcanum/the-flesh-is-like-clay#unlock-1',
  'arcanum/the-green-lords-shade#unlock-1',
])

const line = /_{3,}/g

function mark(item: { id: string; label: { en: string }; blank?: boolean }, fallbackId: string): void {
  if (!/_{3,}/.test(item.label.en)) return
  item.label.en = item.label.en.replace(line, '___')
  item.blank = true
  // An option that is only a line has no words to make its id from.
  if (item.id === '' || item.id.endsWith('/')) item.id = `${item.id}${fallbackId}`
}

function walk(blocks: Block[], entry: Entry): void {
  blocks.forEach((block, index) => {
    if (block.type === 'checkbox') {
      mark(block, 'write-in')
      if (namedBoxes.has(`${entry.id}#${block.id}`)) block.blank = true
    }
    if (block.type === 'text' && entry.kind !== 'move' && nameSentence.test(block.text.en)) {
      blocks[index] = { id: block.id, type: 'fill-in', label: block.text }
    }
    if (block.type === 'repeat') walk(block.blocks, entry)
    if (block.type === 'choice') {
      block.options.forEach((option: ChoiceOption) => {
        mark(option, 'write-in')
        if (option.details) walk(option.details, entry)
      })
    }
  })
}

export function markBlanks(entries: Entry[]): void {
  for (const entry of entries) walk(entry.blocks, entry)
}
