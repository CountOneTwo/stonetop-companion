// Rolling from a move (step 3.3, INTERFACE.md A3): a move's roll block says what is rolled ("roll
// +DEX", "+STR or +DEX", Defy Danger's any stat), and the results block after it says what each band
// means. The result panel shows the band's text, the "either way" text on a hit, and the list a band
// refers to ("ask 1 question from the list below").
import type { Band } from './dice'
import type { Entry, LocalizedText, ResultsBlock, RollBlock, StatKey, StatsBlock, BlockValue } from './model'
import { debilityReference, statReference, timesTicked, valueReference } from './sheet'

/** Which roll of which move was rolled; kept in the history so the text can be shown again. */
export type MoveRollSource = { entryId: string; rollId: string }

/** The results block that goes with a roll block: the first one after it. */
export function resultsFor(entry: Entry, rollId: string): ResultsBlock | undefined {
  const at = entry.blocks.findIndex((b) => b.type === 'roll' && b.id === rollId)
  if (at < 0) return undefined
  return entry.blocks.slice(at + 1).find((b): b is ResultsBlock => b.type === 'results')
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
