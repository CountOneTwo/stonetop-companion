// Book text tailored to the character (step 8.5f, decided 2026-12-08, the user): on a character, a
// move's steps that speak only to another playbook ("If you are the Blessed (or have a sacred pouch)…")
// are left out and the remaining numbered steps renumbered. Book pages to look at (library, finder, a
// book page without a character) keep the full text. Searched the content for such text ("If you are
// the …"): only the Level Up homefront move (Book I p. 528) has it, steps 4 and 5 (OPEN_QUESTIONS 82).
import type { BlockValue, Entry, TextBlock } from './model'
import { isTaken } from './ruleChecks'

type EntryOf = (id: string) => Entry | undefined

/** Who a step is for: any of these playbooks, or anyone who took one of these moves or has one of these inserts. */
export type StepCondition = { playbooks?: string[]; moves?: string[]; inserts?: string[] }

/** The character a text is tailored to. */
export type Reader = { playbookId: string; insertIds: string[]; values: Record<string, BlockValue> }

/** Per entry, per block: the steps only some characters follow. */
export const stepConditions: Record<string, Record<string, StepCondition>> = {
  'move/level-up': {
    // 4) "If you are the Blessed (or have a sacred pouch)": the Seeker's Initiate of the Secret Arts gives one.
    'text-5': { playbooks: ['playbook/the-blessed'], moves: ['move/the-seeker/initiate-of-the-secret-arts'] },
    // 5) "If you are the Lightbearer (or have Invoke the Sun God)": also a borrowed Invoke, or the Invocations insert.
    'text-6': { playbooks: ['playbook/the-lightbearer'], moves: ['move/the-lightbearer/invoke-the-sun-god'], inserts: ['insert/invocations'] },
  },
}

/** Whether a step applies to this character. */
export function stepApplies(condition: StepCondition, reader: Reader, entryOf: EntryOf): boolean {
  if (condition.playbooks?.includes(reader.playbookId)) return true
  if (condition.inserts?.some((id) => reader.insertIds.includes(id))) return true
  const playbook = entryOf(reader.playbookId)
  return !!playbook && !!condition.moves?.some((id) => isTaken(entryOf(id), reader.values, playbook))
}

const numbered = /^(\s*)(\d+)\)/

/**
 * The entry as this character reads it: the steps that don't apply left out, the numbered steps left
 * ("1) … 2) …") renumbered in both languages. The same entry when nothing is left out.
 */
export function tailoredEntry(entry: Entry, reader: Reader, entryOf: EntryOf): Entry {
  const conditions = stepConditions[entry.id]
  if (!conditions) return entry
  const blocks = entry.blocks.filter((block) => !conditions[block.id] || stepApplies(conditions[block.id]!, reader, entryOf))
  if (blocks.length === entry.blocks.length) return entry
  let step = 0
  const renumbered = blocks.map((block) => {
    if (block.type !== 'text' || !numbered.test(block.text.en)) return block
    step += 1
    const text = Object.fromEntries(Object.entries(block.text).map(([language, value]) => [language, typeof value === 'string' ? value.replace(numbered, `$1${step})`) : value]))
    return { ...block, text } as TextBlock
  })
  return { ...entry, blocks: renumbered }
}
