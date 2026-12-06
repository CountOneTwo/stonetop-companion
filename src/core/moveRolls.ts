// Rolling from a move (step 3.3, INTERFACE.md A3): a move's roll block says what is rolled ("roll
// +DEX", "+STR or +DEX", Defy Danger's any stat), and the results block after it says what each band
// means. The result panel shows the band's text, the "either way" text on a hit, and the list a band
// refers to ("ask 1 question from the list below").
import type { Band } from './dice'
import type { Block, Entry, LocalizedText, ResultsBlock, RollBlock, StatKey, StatsBlock, BlockValue } from './model'
import { debilityReference, statReference, timesTicked, valueReference } from './sheet'

/** Which roll of which move was rolled; kept in the history so the text can be shown again. */
export type MoveRollSource = { entryId: string; rollId: string }

/**
 * Where a roll block sits: the list of blocks it is in (the entry's own, or the details of a choice's
 * option, like a background's move: the Heavy's Sheriff), and that option's name.
 */
function rollPlace(blocks: Block[], rollId: string, owner?: LocalizedText): { blocks: Block[]; owner?: LocalizedText } | undefined {
  if (blocks.some((b) => b.type === 'roll' && b.id === rollId)) return { blocks, owner }
  for (const block of blocks) {
    if (block.type !== 'choice') continue
    for (const option of block.options) {
      const found = option.details?.length ? rollPlace(option.details, rollId, option.label) : undefined
      if (found) return found
    }
  }
  return undefined
}

/** The results block that goes with a roll block: the first one after it, in the same list. */
export function resultsFor(entry: Entry, rollId: string): ResultsBlock | undefined {
  const place = rollPlace(entry.blocks, rollId)
  if (!place) return undefined
  const at = place.blocks.findIndex((b) => b.type === 'roll' && b.id === rollId)
  return place.blocks.slice(at + 1).find((b): b is ResultsBlock => b.type === 'results')
}

/** The name a roll goes by: the option it sits in (a background), else the entry's (the move). */
export function rollName(entry: Entry, rollId: string): LocalizedText {
  return rollPlace(entry.blocks, rollId)?.owner ?? entry.name
}

/** What the book says for a band: the band's text, then "either way" on any hit. */
export function bandTexts(results: ResultsBlock | undefined, band: Band): LocalizedText[] {
  if (!results) return []
  const own = band === 'strong' ? results.strongHit : band === 'weak' ? results.weakHit : results.miss
  return [own, band !== 'miss' ? results.eitherWay : undefined].filter((t): t is LocalizedText => !!t)
}

/** The list a band refers to, shown on a hit (on a miss the GM makes a move). */
export function bandList(results: ResultsBlock | undefined, band: Band): LocalizedText[] {
  return band !== 'miss' ? (results?.list ?? []) : []
}

/** A character's score in a stat (undefined until given) and whether a debility hinders it. */
export function characterStat(playbook: Entry | undefined, values: Record<string, BlockValue>, stat: StatKey): { score?: number; debility: boolean } {
  const block = playbook?.blocks.find((b): b is StatsBlock => b.type === 'stats')
  if (!playbook || !block) return { debility: false }
  const reference = valueReference(playbook.id, block.id)
  const value = values[statReference(reference, stat)]
  const debility = block.debilities?.find((d) => d.stats.includes(stat))
  return {
    score: typeof value === 'number' ? value : undefined,
    debility: !!debility && timesTicked(values[debilityReference(reference, debility.id)]) > 0,
  }
}

/** The ways a roll block can be rolled: each stat it names, and "no stat" where allowed. */
export function rollOptions(roll: RollBlock): (StatKey | undefined)[] {
  return [...roll.stats, ...(roll.allowNoStat ? [undefined] : [])]
}
