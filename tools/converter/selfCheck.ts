// Automatic self-checks on the converted entries (docs/ACCURACY.md 2).
// Anything that fails becomes a "spot to check" on the preview page.
import type { Block, Entry } from '../../src/core/model'
import type { Flag } from './flags'
import { plainText } from './inline'
import { findOwnRoll } from './moveBody'
import { bandListFixes } from './corrections'

const handBands = new Set(bandListFixes.map((f) => `${f.entryId}#${f.resultsId}`))

/** Text compared loosely: no markup, no case, single spaces, no punctuation at the ends. */
function normalize(html: string): string {
  return plainText(html)
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.;:]+|[\s,.;:]+$/g, '')
}

/**
 * One "scope" is a list of blocks that belong together: an entry's own blocks, or the blocks of
 * one option of a choice (e.g. a background with its own move).
 */
function scopes(blocks: Block[], where: string): { where: string; blocks: Block[] }[] {
  const result = [{ where, blocks }]
  for (const block of blocks) {
    if (block.type === 'repeat') result.push(...scopes(block.blocks, `${where} → ${block.itemLabel.en}`))
    if (block.type !== 'choice') continue
    for (const option of block.options) {
      if (option.details) result.push(...scopes(option.details, `${where} → ${option.label.en}`))
    }
  }
  return result
}

function allBlockIds(blocks: Block[]): string[] {
  return blocks.flatMap((b) => [b.id, ...(b.type === 'choice' ? b.options.flatMap((o) => allBlockIds(o.details ?? [])) : []), ...(b.type === 'repeat' ? allBlockIds(b.blocks) : [])])
}

/** rollsAsText: ids of moves whose rolls are kept as text on purpose (corrections.ts → rollsAsText). */
export function selfCheck(entries: Entry[], rollsAsText: Set<string> = new Set()): Flag[] {
  const flags: Flag[] = []
  const add = (entry: Entry, message: string) => flags.push({ file: 'self-check', entryId: entry.id, message })
  const ids = new Set<string>()

  for (const entry of entries) {
    if (ids.has(entry.id)) add(entry, `The id "${entry.id}" is used twice.`)
    ids.add(entry.id)
    if (!entry.name.en.trim()) add(entry, 'The entry has no name.')
    const blockIds = allBlockIds(entry.blocks)
    const doubles = blockIds.filter((id, i) => blockIds.indexOf(id) !== i)
    if (doubles.length) add(entry, `Block ids used twice: ${[...new Set(doubles)].join(', ')}.`)
  }

  for (const entry of entries) {
    for (const scope of scopes(entry.blocks, entry.name.en)) {
      // A checkbox's label holds text too (an arcanum's unlock step, Make Pliant the Stone: "rolling +CON: on a 10+ …").
      const texts = scope.blocks.flatMap((b) => (b.type === 'text' ? [normalize(b.text.en)] : b.type === 'checkbox' ? [normalize(b.label.en)] : []))
      const allText = texts.join(' ')
      const roll = scope.blocks.find((b) => b.type === 'roll')
      const results = scope.blocks.find((b) => b.type === 'results')

      // A move whose text says "roll +STAT" should have a roll (and a roll should have results).
      // A roll in a list item belongs to that option (Poltergeist: "Hurl an object at someone and roll +DEX").
      const saysRoll = scope.blocks.some((b) => b.type === 'text' && b.style !== 'bullet' && findOwnRoll(plainText(b.text.en)) !== undefined)
      // A place's local moves ("When you Trade & Barter in Barrier Pass…") stay text there (step 8.6).
      if (saysRoll && !roll && !rollsAsText.has(entry.id)) add(entry, `${scope.where}: the text says "roll +…" but no roll was read.`)
      if (roll && !results) add(entry, `${scope.where}: a roll without results.`)

      // A move that says it can be taken again ("Each time you take this move", "a different playbook
      // each time") must say how often (the boxes printed next to it).
      const taken = scope.blocks.find((b) => b.type === 'checkbox' && b.id === 'taken')
      const saysAgain = /each (?:additional )?time you take this move|different playbook each time/.test(allText)
      if (entry.kind === 'move' && taken?.type === 'checkbox' && saysAgain && !taken.timesTakeable) {
        add(entry, `${scope.where}: the text says it can be taken more than once, but no number of times was read.`)
      }

      // Every result text must appear word for word in the move's text (not the bands written by hand: corrections.ts bandListFixes).
      if (results && !handBands.has(`${entry.id}#${results.id}`)) {
        const bands = [results.strongHit, results.weakHit, results.miss, results.eitherWay, ...(results.list ?? [])]
        for (const band of bands) {
          // Sentence by sentence: a result can go on in the next paragraph (Trade & Barter's miss).
          for (const line of band?.en.split('\n') ?? []) {
            for (const sentence of line.replace(/^• /, '').split(/(?<=[.!?])\s+/)) {
              const piece = normalize(sentence)
              if (piece && !allText.includes(piece)) add(entry, `${scope.where}: the result text "${plainText(sentence)}" is not found word for word in the move.`)
            }
          }
        }
      }

      for (const block of scope.blocks) {
        if (block.type === 'choice' && block.options.length < block.pick) {
          add(entry, `${scope.where}: "${block.label.en}" asks to pick ${block.pick} but has ${block.options.length} options.`)
        }
        if (block.type === 'checkbox') {
          const named = [...(block.rule?.requires ?? []), ...(block.rule?.requiresOneOf ?? []), block.rule?.replaces, block.rule?.requiresAllMarks]
          for (const id of named) if (id && !ids.has(id)) add(entry, `Requires "${id}", which doesn't exist.`)
          if (block.rule?.requiresPlaybook && !ids.has(block.rule.requiresPlaybook)) add(entry, `Requires the playbook "${block.rule.requiresPlaybook}", which doesn't exist.`)
        }
        if (block.type === 'entry-list') {
          for (const id of block.entryIds) if (!ids.has(id)) add(entry, `Lists "${id}", which doesn't exist.`)
        }
        if (block.type === 'starting-moves') {
          const named = [
            ...block.moves,
            ...(block.oneOf ?? []).flat(),
            ...Object.values(block.fromBackground ?? {}).flatMap((b) => [...b.moves, ...(b.oneOf ?? []).flat()]),
          ]
          for (const id of named) if (!ids.has(id)) add(entry, `Starting moves name "${id}", which doesn't exist.`)
        }
      }
    }
  }
  return flags
}
