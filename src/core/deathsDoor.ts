// Death's Door at 0 HP (decided 2026-12-06, the user): when a character's HP drops to 0, the sheet
// shows the move (Book I p. 233, "when you are dying", roll +nothing) and the GM's player card offers
// it. Never forced: it can be closed. Moves and backgrounds that change it are pointed out with their
// text (the Heavy's Hard to Kill and Unstoppable, the Would-be Hero's Destined and Never Gonna Keep
// Me Down): any taken move, or the background picked, whose text speaks of Death's Door.
import { backgroundOf } from './creation'
import type { Block, BlockValue, ChoiceBlock, Entry, LocalizedText } from './model'
import { isTaken } from './ruleChecks'

export const deathsDoorId = 'move/deaths-door'

/** Something of the character's that changes Death's Door: its name and the text that says how. */
export type DeathsDoorTwist = { name: LocalizedText; text: LocalizedText }

const mentions = (block: Block): block is Block & { text: LocalizedText } =>
  'text' in block && typeof block.text === 'object' && !!block.text && /Death.s Door/.test((block.text as LocalizedText).en) && block.type !== 'trigger'

export function deathsDoorTwists(playbook: Entry, values: Record<string, BlockValue>, moves: Entry[]): DeathsDoorTwist[] {
  const twists: DeathsDoorTwist[] = []
  const background = backgroundOf(playbook, values)
  const choice = playbook.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'background')
  const option = choice?.options.find((o) => o.id === background)
  // A background's text may sit in its details or in blocks after the choice ("background/destined/after/…").
  const backgroundBlocks = option ? [...(option.details ?? []), ...playbook.blocks.filter((b) => b.id.startsWith(`background/${option.id}/`))] : []
  for (const block of backgroundBlocks.filter(mentions)) twists.push({ name: option!.label, text: block.text })
  for (const move of moves) {
    if (move.id === deathsDoorId || !isTaken(move, values, playbook)) continue
    const block = move.blocks.filter(mentions).at(-1)
    if (block) twists.push({ name: move.name, text: block.text })
  }
  return twists
}

/** The moves to look through: every move whose text speaks of Death's Door. */
export const deathsDoorMoves = (entries: Entry[]): Entry[] => entries.filter((e) => e.kind === 'move' && e.id !== deathsDoorId && e.blocks.some(mentions))
