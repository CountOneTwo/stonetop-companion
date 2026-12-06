// Character creation, step by step (CHARACTER_SHEET.md 3, DATA_MODEL.md 5; step 4.2). The steps come
// from the playbook itself: one step per heading, in the book's order (Background, Instinct,
// Appearance, Place of origin and name, Stats, Special possessions, Moves, the playbook's own lists,
// Introductions), so no playbook is written into the code. For each step:
//   - what is still missing ("1 of 2 picked"; a reminder, never a block, RULE_CHECKS.md 3);
//   - "pick for me": random picks for what is still open in that step (options, the scores left,
//     a name from the place of origin's list, the starting moves the book gives and the rest of
//     your choice).
// The starting moves are checked from the playbook's starting-moves data: the moves everyone starts
// with, the background's moves, one of each "A OR B", and the number of your own choice.
// One step is the app's own (decided 2026-12-06, the user): "Inserts", right before the
// introductions: the inserts the playbook or a taken move brings, to attach with a tap.
import type { Random } from './dice'
import type { Block, BlockValue, CheckboxBlock, ChoiceBlock, Entry, FillInBlock, LocalizedText, StartingMovesBlock, StatKey } from './model'
import { isTaken, unmetRequirements } from './ruleChecks'
import { statRaiseMax } from './statRaise'
import { listedEntryIds, pickCount, pickCountReference, pickedOptions, scoresLeft, statReference, valueReference, withExtraPicks } from './sheet'

type EntryOf = (id: string) => Entry | undefined
type Values = Record<string, BlockValue>
export type ValueChange = [reference: string, value: BlockValue | undefined]

export type CreationStep = {
  /** The heading's block id ("heading/background"), or "start" for text before the first heading. */
  id: string
  /** The heading as printed, without "(Choose 1)". */
  title?: LocalizedText
  blocks: Block[]
}

const plain = (html: string) => html.replace(/<[^>]+>/g, '')
/** "Background (Choose 1)", "Background Choose 1.", "Special possessions (Pick 2, in addition…)" → the name. */
const bareHeading = (text: string) => plain(text).replace(/\s*\(.*$/, '').replace(/\s+(Choose|Pick|Wähle)\b.*$/i, '').trim()

/** The id of the app's own step for attaching inserts. */
export const insertsStepId = 'inserts'

/**
 * The inserts a playbook or a move brings (Book I): the Ranger's Animal Companion move ("see the Animal
 * Companion insert"), the Marshal's Crew move, the Lightbearer's Invoke the Sun God ("see the
 * Invocations insert"), and the Blessed's initiates ("see the Initiates of Danu insert"). The
 * Inventory isn't here: every character has it.
 */
const insertSources: { insertId: string; from: string }[] = [
  { insertId: 'insert/animal-companion', from: 'move/the-ranger/animal-companion' },
  { insertId: 'insert/crew', from: 'move/the-marshal/crew' },
  { insertId: 'insert/invocations', from: 'move/the-lightbearer/invoke-the-sun-god' },
  { insertId: 'insert/initiates-of-danu', from: 'playbook/the-blessed' },
]

/** The inserts this character's playbook or taken moves bring, and what brings each (a move or the playbook). */
export function suggestedInserts(playbook: Entry, values: Values, entryOf: EntryOf): { insertId: string; from: string }[] {
  return insertSources.filter(({ from }) => from === playbook.id || (from.startsWith('move/') && isTaken(entryOf(from), values, playbook)))
}

/** The playbook's creation steps: one per heading, and the inserts step before the introductions. Tracks (HP, XP, level) aren't part of creation. */
export function creationSteps(playbook: Entry): CreationStep[] {
  const steps = headingSteps(playbook)
  const at = steps.findIndex((s) => s.title?.en === 'Introductions')
  steps.splice(at < 0 ? steps.length : at, 0, { id: insertsStepId, title: { en: 'Inserts', de: 'Beiblätter' }, blocks: [] })
  return steps
}

function headingSteps(playbook: Entry): CreationStep[] {
  const steps: CreationStep[] = []
  let lead: Block[] = []
  for (const block of playbook.blocks) {
    if (block.type === 'track') continue
    if (block.type === 'text' && block.style === 'heading') {
      const title: LocalizedText = { en: bareHeading(block.text.en), ...(block.text.de ? { de: bareHeading(block.text.de) } : {}) }
      steps.push({ id: block.id, title, blocks: [...lead, block] })
      lead = []
    } else if (steps.length) steps[steps.length - 1].blocks.push(block)
    else lead.push(block)
  }
  if (lead.length) steps.unshift({ id: 'start', blocks: lead })
  return steps
}

/** Something still open in a step: the key of its text and what goes into it. */
export type Gap = { key: string; label?: LocalizedText; picked?: number; pick?: number; left?: number; ids?: string[] }

const choiceReference = (playbook: Entry, choice: ChoiceBlock) => valueReference(playbook.id, choice.id)
const neededPicks = (playbook: Entry, choice: ChoiceBlock, values: Values) => pickCount(values[pickCountReference(choiceReference(playbook, choice))], choice)
const statKeys: StatKey[] = ['STR', 'DEX', 'INT', 'WIS', 'CON', 'CHA']
const boxOf = (entry: Entry | undefined) => (entry?.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)

/** What is still open in a step: picks short of the count, stats without a score, no name, starting moves, inserts not attached. */
export function stepGaps(step: CreationStep, playbook: Entry, values: Values, entryOf: EntryOf, insertIds?: string[]): Gap[] {
  const gaps: Gap[] = []
  if (step.id === insertsStepId && insertIds) {
    for (const { insertId, from } of suggestedInserts(playbook, values, entryOf)) {
      if (!insertIds.includes(insertId)) gaps.push({ key: from.startsWith('move/') ? 'creation.gap.insert' : 'creation.gap.insertPlaybook', ids: [insertId], label: entryOf(from)?.name })
    }
  }
  for (const block of step.blocks) {
    if (block.type === 'choice') {
      const choice = withExtraPicks(block, values, entryOf)
      const picked = pickedOptions(values[choiceReference(playbook, choice)], choice).length
      const pick = neededPicks(playbook, choice, values)
      if (choice.options.length && picked < pick) gaps.push({ key: 'creation.gap.pick', label: choice.label, picked, pick })
    } else if (block.type === 'stats' && block.valuesToAssign) {
      const left = statKeys.filter((stat) => typeof values[statReference(valueReference(playbook.id, block.id), stat)] !== 'number').length
      if (left) gaps.push({ key: 'creation.gap.stats', left })
    } else if (block.type === 'fill-in' && block.id === 'name') {
      const name = values[valueReference(playbook.id, block.id)]
      if (typeof name !== 'string' || !name.trim()) gaps.push({ key: 'creation.gap.name' })
    } else if (block.type === 'starting-moves') {
      gaps.push(...startingMoveGaps(block, playbook, values, entryOf))
    }
  }
  return gaps
}

/** The background picked (the playbook's choice with id "background"). */
export function backgroundOf(playbook: Entry, values: Values): string | undefined {
  const choice = playbook.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'background')
  return choice ? pickedOptions(values[choiceReference(playbook, choice)], choice)[0] : undefined
}

/** What the starting moves ask for, with the background's part. */
export function startingRules(block: StartingMovesBlock, playbook: Entry, values: Values) {
  const background = block.fromBackground?.[backgroundOf(playbook, values) ?? '']
  const backgroundMoves = background?.moves ?? []
  const backgroundCount = block.backgroundCount === 'all' || block.backgroundCount === undefined ? backgroundMoves.length : Math.min(block.backgroundCount, backgroundMoves.length)
  return { backgroundMoves, backgroundCount, groups: [...(block.oneOf ?? []), ...(background?.oneOf ?? [])] }
}

/** The starting moves still open: a fixed move unticked, the background's, one of each group, your own picks. */
export function startingMoveGaps(block: StartingMovesBlock, playbook: Entry, values: Values, entryOf: EntryOf): Gap[] {
  const taken = (id: string) => isTaken(entryOf(id), values, playbook)
  const { backgroundMoves, backgroundCount, groups } = startingRules(block, playbook, values)
  const gaps: Gap[] = []
  const fixedMissing = block.moves.filter((id) => !taken(id))
  if (fixedMissing.length) gaps.push({ key: 'creation.gap.fixedMoves', ids: fixedMissing })
  const fromBackground = backgroundMoves.filter(taken).length
  if (fromBackground < backgroundCount) gaps.push({ key: 'creation.gap.backgroundMoves', ids: backgroundMoves, picked: fromBackground, pick: backgroundCount })
  for (const group of groups) if (!group.some(taken)) gaps.push({ key: 'creation.gap.oneOf', ids: group })
  // Your own choice: the taken moves that none of the above accounts for.
  const accounted = new Set([...block.moves, ...backgroundMoves, ...groups.flat()])
  const own = listedEntryIds(playbook).filter((id) => !accounted.has(id) && taken(id)).length
  if (own < block.ofChoice) gaps.push({ key: 'creation.gap.ownMoves', picked: own, pick: block.ofChoice })
  return gaps
}

function shuffled<T>(items: T[], random: Random): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** "Aerona, Arthfael, Cadmor, or Trystan" → the names; nothing for a text that isn't such a list. */
export function namesIn(text: string): string[] {
  const parts = plain(text)
    .replace(/[.;:]+$/, '')
    .split(/,\s*(?:or\s+|oder\s+)?|\s+(?:or|oder)\s+/)
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.length >= 3 && parts.every((p) => /^\p{Lu}[\p{L}'’-]*(?: \p{Lu}[\p{L}'’-]*)?$/u.test(p)) ? parts : []
}

/** The names the picked place of origin offers ("Aerona, Arthfael, …"). */
function originNames(playbook: Entry, values: Values): string[] {
  const choice = playbook.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'origin')
  if (!choice) return []
  const picked = pickedOptions(values[choiceReference(playbook, choice)], choice)[0]
  const namesOf = (option: ChoiceBlock['options'][number] | undefined) => (option?.details ?? []).flatMap((b) => (b.type === 'text' ? namesIn(b.text.en) : []))
  const own = namesOf(choice.options.find((o) => o.id === picked))
  // Gordin's Delve says "pick a name from any list"; the Wild mixes words: any list then.
  return own.length ? own : choice.options.flatMap(namesOf)
}

/** Random picks for what is still open in a step, as value changes. Nothing already picked changes. */
export function pickForMe(step: CreationStep, playbook: Entry, values: Values, entryOf: EntryOf, random: Random): ValueChange[] {
  const changes: ValueChange[] = []
  let current: Values = { ...values }
  const apply = (reference: string, value: BlockValue) => {
    changes.push([reference, value])
    current = { ...current, [reference]: value }
  }
  for (const block of step.blocks) {
    if (block.type === 'choice') {
      const choice = withExtraPicks(block, current, entryOf)
      const reference = choiceReference(playbook, choice)
      const picked = pickedOptions(current[reference], choice)
      const need = neededPicks(playbook, choice, current) - picked.length
      // Options with a line to write on need the player's words.
      const open = choice.options.filter((o) => !picked.includes(o.id) && !o.blank)
      if (need > 0 && open.length) apply(reference, [...picked, ...shuffled(open, random).slice(0, need).map((o) => o.id)])
    } else if (block.type === 'stats' && block.valuesToAssign) {
      const at = (stat: StatKey) => statReference(valueReference(playbook.id, block.id), stat)
      const empty = statKeys.filter((stat) => typeof current[at(stat)] !== 'number')
      const given = statKeys.map((stat) => current[at(stat)]).map((v) => (typeof v === 'number' ? v : undefined))
      // The scores not yet given, each as often as printed (scoresLeft lists each once, for a menu).
      const free = [...block.valuesToAssign]
      for (const score of given) if (score !== undefined && free.includes(score)) free.splice(free.indexOf(score), 1)
      if (!free.length) free.push(...scoresLeft(block.valuesToAssign, given))
      const order = shuffled(free, random)
      empty.forEach((stat, i) => order[i] !== undefined && apply(at(stat), order[i]))
    } else if (block.type === 'fill-in' && block.id === 'name') {
      const reference = valueReference(playbook.id, (block as FillInBlock).id)
      const name = current[reference]
      const names = originNames(playbook, current)
      if ((typeof name !== 'string' || !name.trim()) && names.length) apply(reference, names[Math.floor(random() * names.length)])
    } else if (block.type === 'starting-moves') {
      for (const [reference, value] of startingMovePicks(block, playbook, current, entryOf, random)) apply(reference, value as BlockValue)
    }
  }
  return changes
}

/** Ticks the starting moves the book gives, one of each group, and random level-1 moves for the rest. */
function startingMovePicks(block: StartingMovesBlock, playbook: Entry, values: Values, entryOf: EntryOf, random: Random): ValueChange[] {
  const changes: ValueChange[] = []
  let current = values
  const taken = (id: string) => isTaken(entryOf(id), current, playbook)
  const tick = (id: string) => {
    const box = boxOf(entryOf(id))
    if (!box || taken(id)) return
    const reference = valueReference(id, box.id)
    changes.push([reference, true])
    current = { ...current, [reference]: true }
  }
  const { backgroundMoves, backgroundCount, groups } = startingRules(block, playbook, values)
  block.moves.forEach(tick)
  const fromBackground = backgroundMoves.filter(taken).length
  shuffled(backgroundMoves.filter((id) => !taken(id)), random).slice(0, Math.max(0, backgroundCount - fromBackground)).forEach(tick)
  for (const group of groups) if (!group.some(taken)) tick(group[Math.floor(random() * group.length)])
  const accounted = new Set([...block.moves, ...backgroundMoves, ...groups.flat()])
  const own = () => listedEntryIds(playbook).filter((id) => !accounted.has(id) && taken(id)).length
  const candidates = listedEntryIds(playbook).filter((id) => {
    const move = entryOf(id)
    const box = boxOf(move)
    // Not a move that raises a stat: which stat is the player's call (statRaise.ts).
    return move && box && !accounted.has(id) && !taken(id) && !box.borrows && statRaiseMax(move) === undefined && unmetRequirements(box.rule, playbook, current, entryOf).length === 0
  })
  for (const id of shuffled(candidates, random)) {
    if (own() >= block.ofChoice) break
    // Requirements can change as moves are ticked (one needs another): check again.
    if (unmetRequirements(boxOf(entryOf(id))?.rule, playbook, current, entryOf).length === 0) tick(id)
  }
  return changes
}

