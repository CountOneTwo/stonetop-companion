// Seasons Change (step 9.8, decided 2026-12-08, OQ 97 a, 98 d): the homefront move as a flow. The
// steading keeps the current season; the flow suggests the next. Each season as the book says (Book I
// pp. 517–518): spring and autumn roll +Fortunes; summer rolls +Fortunes, then makes 1d4−1 Surplus;
// the harvest makes 1d4 Surplus (asked at the start of winter, unless counted already); winter eats
// 1d4+Population (1d2 for a hamlet, 2d6 for a town or city, p. 518) and, if short, Surplus drops to 0,
// Fortunes −1 for the roll, and one of four consequences; then +Fortunes. Fortunes back to +1 at the end.
// Two seasonal gains apply (Population boom, Unexpected bounty); the other gains and the winter's
// consequences (but "Reduce Population by 1") become reminders on the steading. Everything is shown in
// one summary, each line can be unticked, before it changes the steading.
import type { Band } from './dice'
import type { Steading } from './steading'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter']

export type GainId = 'population-boom' | 'tor-s-blessing' | 'unexpected-bounty' | 'trade-opportunity' | 'interesting-news' | 'valuable-insight'
export const gainIds: GainId[] = ['population-boom', 'tor-s-blessing', 'unexpected-bounty', 'trade-opportunity', 'interesting-news', 'valuable-insight']

/** The winter's four consequences when Surplus runs short, in the book's order (the move's text-10 … 13). */
export type WinterPick = 'population' | 'resource' | 'npc' | 'pc'
export const winterPicks: WinterPick[] = ['population', 'resource', 'npc', 'pc']

/**
 * A reminder left on the steading: a gain to play out, a winter consequence, the winter's second meal
 * ('winter-more'), or a consequence still to pick after it ran short ('winter-pick').
 */
export type SeasonNote = { id: string; kind: GainId | WinterPick | 'winter-more' | 'winter-pick'; season: Season }

/** The season after this one; spring when none is kept yet. */
export function nextSeason(season: Season | undefined): Season {
  return season ? seasons[(seasons.indexOf(season) + 1) % 4] : 'spring'
}

/** The move's block that starts each season's part (the trigger and its bands). */
export const seasonBlocks: Record<Season, string[]> = {
  spring: ['text-1', 'text-2'],
  summer: ['text-3', 'text-4', 'text-5'],
  autumn: ['text-6', 'text-7'],
  winter: ['text-9', 'text-10', 'text-11', 'text-12', 'text-13', 'text-14', 'text-15'],
}

/** How many seasonal gains a +Fortunes roll gives (p. 518: 7+ in spring or autumn, 7–9 in summer 1, 10+ in summer 2). */
export function gainsFor(season: Season, band: Band | undefined): number {
  if (!band || band === 'miss' || season === 'winter') return 0
  return season === 'summer' && band === 'strong' ? 2 : 1
}

/** The die the winter eats with, by the steading's size (p. 518), before Population is added. */
export function winterDie(size: string): { count: number; sides: number } {
  if (size === 'hamlet') return { count: 1, sides: 2 }
  if (size === 'town' || size === 'city') return { count: 2, sides: 6 }
  return { count: 1, sides: 4 }
}

/** What was rolled and picked in the flow. Dice are the dice alone (no stat added). */
export type SeasonOutcome = {
  season: Season
  /** Winter: the harvest's 1d4, unless it was counted already. */
  harvest?: number
  /** Winter: the dice eaten with (Population is added here). */
  eaten?: number
  winterPick?: WinterPick
  /** The +Fortunes roll's band. */
  band?: Band
  gains: GainId[]
  /** Summer: the 1d4 rolled (1 is taken off here). */
  summerDie?: number
}

/** Winter's meal: how much is eaten, and whether the Surplus (after the harvest) ran short. */
export function winterMeal(steading: Steading, outcome: SeasonOutcome): { eaten: number; short: boolean; before: number } | undefined {
  if (outcome.season !== 'winter' || outcome.eaten === undefined) return undefined
  const before = steading.surplus + (outcome.harvest ?? 0)
  const eaten = Math.max(0, outcome.eaten + steading.stats.population)
  return { eaten, short: eaten > before, before }
}

/** The Fortunes to roll with: winter's shortage takes 1 off first. */
export function fortunesToRoll(steading: Steading, outcome: SeasonOutcome): number {
  return steading.stats.fortunes - (winterMeal(steading, outcome)?.short ? 1 : 0)
}

/** One part of a number's change, for the summary to explain itself ("harvest +3"). */
export type ChangePart = { key: 'harvest' | 'eaten' | 'short' | 'summer' | 'bounty' | 'boom' | 'winter-pick'; by: number }

/** A line of the summary, to tick or untick. */
export type SeasonChange =
  | { id: 'surplus'; from: number; to: number; parts: ChangePart[] }
  | { id: 'fortunes'; from: number; to: number }
  | { id: 'population'; from: number; to: number; parts: ChangePart[] }
  | { id: 'season'; from?: Season; to: Season }
  | { id: 'clear-notes'; count: number }
  | { id: `note:${string}`; note: SeasonNote }

/**
 * The summary's lines for an outcome, from the steading as it is. Lines that change nothing are left
 * out. Each line's id stays the same when the summary is worked out again (a reminder's is
 * `note:<kind>`), so a line the GM unticked stays unticked when a die changes (code review
 * 2026-12-09, finding 16); the reminders get their own ids when applied.
 */
export function seasonChanges(steading: Steading, outcome: SeasonOutcome): SeasonChange[] {
  const lines: SeasonChange[] = []
  const surplusParts: ChangePart[] = []
  let surplus = steading.surplus
  const meal = winterMeal(steading, outcome)
  if (outcome.harvest !== undefined) {
    surplus += outcome.harvest
    surplusParts.push({ key: 'harvest', by: outcome.harvest })
  }
  if (meal) {
    const by = meal.short ? -surplus : -meal.eaten
    surplus += by
    surplusParts.push({ key: meal.short ? 'short' : 'eaten', by })
  }
  if (outcome.season === 'summer' && outcome.summerDie !== undefined) {
    const by = Math.max(0, outcome.summerDie - 1)
    surplus += by
    surplusParts.push({ key: 'summer', by })
  }
  if (outcome.gains.includes('unexpected-bounty')) {
    surplus += 1
    surplusParts.push({ key: 'bounty', by: 1 })
  }
  if (surplus !== steading.surplus) lines.push({ id: 'surplus', from: steading.surplus, to: surplus, parts: surplusParts })

  // Fortunes are reset to +1 whatever the result (winter's −1 was only for the roll).
  if (steading.stats.fortunes !== 1) lines.push({ id: 'fortunes', from: steading.stats.fortunes, to: 1 })

  let population = steading.stats.population
  const populationParts: ChangePart[] = []
  if (outcome.gains.includes('population-boom')) {
    const to = Math.min(3, population + 1)
    populationParts.push({ key: 'boom', by: to - population })
    population = to
  }
  if (meal?.short && outcome.winterPick === 'population') {
    const to = Math.max(-1, population - 1)
    populationParts.push({ key: 'winter-pick', by: to - population })
    population = to
  }
  if (populationParts.length) lines.push({ id: 'population', from: steading.stats.population, to: population, parts: populationParts })

  if (steading.season !== outcome.season) lines.push({ id: 'season', from: steading.season, to: outcome.season })
  const old = (steading.seasonNotes ?? []).length
  if (old) lines.push({ id: 'clear-notes', count: old })

  const notes: SeasonNote[] = [
    ...outcome.gains.filter((g) => g !== 'population-boom' && g !== 'unexpected-bounty').map((kind) => ({ id: '', kind, season: outcome.season })),
    ...(meal?.short && outcome.winterPick && outcome.winterPick !== 'population' ? [{ id: '', kind: outcome.winterPick, season: outcome.season }] : []),
    ...(outcome.season === 'winter' && (outcome.band === 'weak' || outcome.band === 'miss') ? [{ id: '', kind: 'winter-more' as const, season: outcome.season }] : []),
  ]
  const seen = new Map<string, number>()
  for (const note of notes) {
    const count = seen.get(note.kind) ?? 0
    seen.set(note.kind, count + 1)
    lines.push({ id: `note:${note.kind}${count ? `-${count + 1}` : ''}`, note })
  }
  return lines
}

/** The steading with the ticked lines of the summary applied; each reminder added gets an id from `newId`. */
export function applySeasonChanges(steading: Steading, lines: SeasonChange[], ticked: Set<string>, newId: () => string): Steading {
  const next: Steading = { ...steading, stats: { ...steading.stats }, seasonNotes: [...(steading.seasonNotes ?? [])] }
  const on = lines.filter((l) => ticked.has(l.id))
  for (const line of on) {
    if (line.id === 'surplus') next.surplus = Math.max(0, line.to)
    else if (line.id === 'fortunes') next.stats.fortunes = line.to
    else if (line.id === 'population') next.stats.population = line.to
    else if (line.id === 'season') next.season = line.to
    else if (line.id === 'clear-notes') next.seasonNotes = []
  }
  for (const line of on) if ('note' in line) next.seasonNotes!.push({ ...line.note, id: newId() })
  return next
}

/**
 * The winter's second meal (a 7–9 or 6- on winter's Fortunes roll, its reminder `noteId`): eats the dice +
 * Population. If short: Surplus 0 and Fortunes −1, and the reminder becomes one to pick a consequence.
 */
export function eatAgain(steading: Steading, dice: number, noteId?: string): { steading: Steading; eaten: number; short: boolean } {
  const eaten = Math.max(0, dice + steading.stats.population)
  const short = eaten > steading.surplus
  return {
    eaten,
    short,
    steading: {
      ...steading,
      surplus: short ? 0 : steading.surplus - eaten,
      stats: short ? { ...steading.stats, fortunes: Math.max(-1, steading.stats.fortunes - 1) } : steading.stats,
      seasonNotes: (steading.seasonNotes ?? []).flatMap((n) => (n.id !== noteId ? [n] : short ? [{ ...n, kind: 'winter-pick' as const }] : [])),
    },
  }
}

/** A winter consequence picked for the reminder `noteId` (after the second meal): Population −1 applies, the others become reminders. */
export function pickWinterConsequence(steading: Steading, noteId: string, pick: WinterPick): Steading {
  const notes = steading.seasonNotes ?? []
  if (pick === 'population') return { ...steading, stats: { ...steading.stats, population: Math.max(-1, steading.stats.population - 1) }, seasonNotes: notes.filter((n) => n.id !== noteId) }
  return { ...steading, seasonNotes: notes.map((n) => (n.id === noteId ? { ...n, kind: pick } : n)) }
}
