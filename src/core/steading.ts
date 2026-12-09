// The steading (step 8.3, decided 2026-12-07, the user): Stonetop's own playbook (Book I p. 154–165),
// kept with the campaign on each device (every device its own; shared by file: the campaign file, the
// backup, and the steading's own file). Size, the four stats and Surplus, the three debilities, the
// resources and fortifications, places of interest, the improvements with their requirements ticked
// off, the common assets and coins, residents and neighbors, the content lists and notes.
// The book's text is data (src/content/steading.json, written by tools/content/steading.mjs).
import data from '../content/steading.json'
import type { LocalizedText, SteadingStat } from './model'
import type { Season, SeasonNote } from './seasons'
import { readSyncPart, type FileSync } from './syncFile'

export type SteadingStatId = 'fortunes' | 'population' | 'prosperity' | 'defenses'

/** A line of a list (resources, fortifications, places, assets): one of the book's (`key`) or written in. */
export type SteadingLine = { id: string; key?: string; label?: LocalizedText; text?: string; note?: string; lost?: boolean }

/** A resident or neighbor. */
export type SteadingNpc = { id: string; name: string; pronouns?: string; occupation?: string; traits?: string; home?: string }

export type Coins = { purses: number; handfuls: number; coins: number }

/** An improvement's progress: the requirements ticked ("group/item"), and whether it's done (its benefits gained). */
export type ImprovementProgress = { ticks: string[]; done?: boolean; note?: string }

/** One the GM reveals in play (Book I p. 160: name, summary, requirements, effects). */
export type CustomImprovement = { id: string; name: string; summary?: string; requirements?: string; effects?: string; done?: boolean }

export type Steading = {
  size: string
  stats: Record<SteadingStatId, number>
  surplus: number
  debilities: string[]
  resources: SteadingLine[]
  fortifications: SteadingLine[]
  places: SteadingLine[]
  improvements: Record<string, ImprovementProgress>
  /** The book's improvements the GM hid: not available in this campaign (step 8.5b). */
  hiddenImprovements: string[]
  customImprovements: CustomImprovement[]
  assets: SteadingLine[]
  silver: Coins
  gold: Coins
  residents: SteadingNpc[]
  neighbors: SteadingNpc[]
  content: { excluded: string; veiled: string; special: string }
  notes: string
  /** The season now (9.8), once Seasons Change was gone through here. */
  season?: Season
  /** Reminders from Seasons Change: gains to play out, winter consequences, the winter's second meal. */
  seasonNotes?: SeasonNote[]
}

export type RequirementGroup = { need: number | 'all'; heading?: LocalizedText; items: LocalizedText[] }
export type Improvement = {
  id: string
  name: LocalizedText
  summary: LocalizedText
  requirements: RequirementGroup[]
  effect: LocalizedText
  stats?: Partial<Record<SteadingStatId, number>>
  resource?: LocalizedText
  fortification?: LocalizedText
}
type Labelled = { id: string; label: LocalizedText }

export const steadingData = data as unknown as {
  sizes: (Labelled & { people: string; effect?: LocalizedText })[]
  startSize: string
  stats: (Labelled & { id: SteadingStatId; start: number; meaning: LocalizedText })[]
  statRange: [number, number]
  surplus: { start: number; meaning: LocalizedText }
  debilities: (Labelled & { cause: LocalizedText; effect: LocalizedText })[]
  resources: Labelled[]
  fortifications: Labelled[]
  places: Labelled[]
  improvementsNote: LocalizedText
  improvements: Improvement[]
  assets: Labelled[]
  assetsNote: LocalizedText
  residentOccupations: LocalizedText[]
  residentsNote: LocalizedText
  neighborsNote: LocalizedText
  nameLists: Labelled[]
  names: Record<string, string[]>
  traits: string[]
  content: { intro: LocalizedText; excluded: LocalizedText; veiled: LocalizedText; special: LocalizedText }
}

const noCoins = (): Coins => ({ purses: 0, handfuls: 0, coins: 0 })
const fromBook = (lines: Labelled[]): SteadingLine[] => lines.map((l) => ({ id: l.id, key: l.id }))

/** A new steading as the book starts it: a village, Fortunes +1, Surplus 1, the printed lists. */
export function newSteading(): Steading {
  return {
    size: steadingData.startSize,
    stats: Object.fromEntries(steadingData.stats.map((s) => [s.id, s.start])) as Record<SteadingStatId, number>,
    surplus: steadingData.surplus.start,
    debilities: [],
    resources: fromBook(steadingData.resources),
    fortifications: fromBook(steadingData.fortifications),
    places: fromBook(steadingData.places),
    improvements: {},
    hiddenImprovements: [],
    customImprovements: [],
    assets: fromBook(steadingData.assets),
    silver: noCoins(),
    gold: noCoins(),
    // The tradesfolk the book prints (Book I p. 162), to be named.
    residents: steadingData.residentOccupations.map((occupation, i) => ({ id: `book-${i + 1}`, name: '', occupation: occupation.en })),
    neighbors: [],
    content: { excluded: '', veiled: '', special: '' },
    notes: '',
  }
}

/**
 * A resident's occupation in the language shown: the book's tradesfolk ("book-1" … with the printed English
 * occupation, unchanged) read in German when German is shown; anything written by hand stays as written.
 */
export function npcOccupation(npc: SteadingNpc, language: 'en' | 'de'): string {
  const book = /^book-(\d+)$/.exec(npc.id)
  const printed = book ? steadingData.residentOccupations[Number(book[1]) - 1] : undefined
  if (printed && npc.occupation === printed.en) return printed[language] ?? printed.en
  return npc.occupation ?? ''
}

/** A stored steading with anything missing filled in (an older or hand-made file). */
export function completeSteading(stored: Partial<Steading> | undefined): Steading {
  const fresh = newSteading()
  if (!stored) return fresh
  return { ...fresh, ...stored, stats: { ...fresh.stats, ...(stored.stats ?? {}) }, content: { ...fresh.content, ...(stored.content ?? {}) } }
}

/** The text of a list line: the book's in the language shown, or what was written. */
export function lineText(line: SteadingLine, list: Labelled[], language: 'en' | 'de'): string {
  if (line.text !== undefined) return line.text
  const label = line.label ?? list.find((l) => l.id === line.key)?.label
  return label ? (label[language] ?? label.en) : ''
}

const statIds: Record<SteadingStat, SteadingStatId> = { Fortunes: 'fortunes', Population: 'population', Prosperity: 'prosperity', Defenses: 'defenses' }

/**
 * The number to roll with a steading stat (the roll still asks, prefilled with this): the stat, and
 * for Prosperity 1 lower while the steading is lacking (Book I p. 67).
 */
export function rollValue(steading: Steading, stat: SteadingStat): { value: number; lacking: boolean } {
  const id = statIds[stat]
  const lacking = id === 'prosperity' && steading.debilities.includes('lacking')
  return { value: steading.stats[id] - (lacking ? 1 : 0), lacking }
}

/** Where a stat's number comes from (step 8.5b): the book's start, each improvement done, the rest by hand. */
export type StatBreakdown = {
  value: number
  start: number
  /** Why the start isn't the book's (Township: Population +0). */
  startReason?: 'township'
  improvements: { id: string; name: LocalizedText; by: number }[]
  byHand: number
  /** The number rolled, when it differs (Prosperity while lacking). */
  roll?: number
}

export function statBreakdown(steading: Steading, id: SteadingStatId): StatBreakdown {
  const township = id === 'population' && !!steading.improvements.township?.done
  const start = township ? 0 : (steadingData.stats.find((s) => s.id === id)?.start ?? 0)
  // After Township the Population starts again at +0: earlier changes to it are gone.
  const improvements = township
    ? []
    : steadingData.improvements.filter((i) => steading.improvements[i.id]?.done && i.stats?.[id]).map((i) => ({ id: i.id, name: i.name, by: i.stats![id]! }))
  const value = steading.stats[id]
  const byHand = value - start - improvements.reduce((sum, i) => sum + i.by, 0)
  const lacking = id === 'prosperity' && steading.debilities.includes('lacking')
  return { value, start, startReason: township ? 'township' : undefined, improvements, byHand, roll: lacking ? value - 1 : undefined }
}

/** An improvement's state, for sorting the list: done, in progress (something ticked), not started, hidden. */
export function improvementState(steading: Steading, improvement: Improvement): 'done' | 'progress' | 'new' | 'hidden' {
  const progress = steading.improvements[improvement.id]
  if (progress?.done) return 'done'
  if (steading.hiddenImprovements.includes(improvement.id)) return 'hidden'
  return progress?.ticks.length ? 'progress' : 'new'
}

/** The first sentence of an improvement's effect, shown while it's folded. */
export function effectSummary(improvement: Improvement, language: 'en' | 'de'): string {
  const text = (improvement.effect[language] ?? improvement.effect.en).split('\n')[0]
  const end = text.search(/[.!](\s|$)/)
  return end < 0 ? text : text.slice(0, end + 1)
}

export type ListName = 'resources' | 'fortifications' | 'places' | 'assets'

/**
 * Lines that can be added back to a list (step 8.5b): the book's lines not on it, and the lines of
 * improvements done that were taken off.
 */
export function linesToAdd(steading: Steading, list: ListName): SteadingLine[] {
  const book = (steadingData[list] as Labelled[]).filter((l) => !steading[list].some((line) => line.key === l.id)).map((l) => ({ id: l.id, key: l.id }))
  const field = list === 'resources' ? 'resource' : list === 'fortifications' ? 'fortification' : undefined
  const fromImprovements = field
    ? steadingData.improvements
        .filter((i) => i[field] && steading.improvements[i.id]?.done && !steading[list].some((line) => line.id === `improvement-${i.id}`))
        .map((i) => ({ id: `improvement-${i.id}`, label: i[field]! }))
    : []
  return [...book, ...fromImprovements]
}

/** Ticks of one requirement group, as stored ("<group>/<item>"). */
export const tickKey = (group: number, item: number) => `${group}/${item}`

/** Whether a requirement group is met: all of it, or the number it asks for. */
export function groupMet(group: RequirementGroup, groupIndex: number, ticks: string[]): boolean {
  const ticked = group.items.filter((_, i) => ticks.includes(tickKey(groupIndex, i))).length
  return ticked >= (group.need === 'all' ? group.items.length : group.need)
}

/** Whether all of an improvement's requirements are met (its benefits are then gained). */
export function requirementsMet(improvement: Improvement, progress: ImprovementProgress | undefined): boolean {
  const ticks = progress?.ticks ?? []
  return improvement.requirements.every((group, i) => groupMet(group, i, ticks))
}

/** Ticks or unticks a requirement. */
export function toggleTick(progress: ImprovementProgress | undefined, key: string): ImprovementProgress {
  const ticks = progress?.ticks ?? []
  return { ...progress, ticks: ticks.includes(key) ? ticks.filter((k) => k !== key) : [...ticks, key] }
}

/**
 * Marking an improvement done: its benefits that the app can apply (stats +1, a line added to the
 * Resources or Fortifications list, Township's size and Population). Unmarking takes them back.
 */
export function markImprovementDone(steading: Steading, improvement: Improvement, done: boolean): Steading {
  const sign = done ? 1 : -1
  const [low, high] = steadingData.statRange
  const stats = { ...steading.stats }
  for (const [id, by] of Object.entries(improvement.stats ?? {}) as [SteadingStatId, number][]) stats[id] = Math.max(low, Math.min(high, stats[id] + sign * by))
  const lineId = `improvement-${improvement.id}`
  const addLine = (lines: SteadingLine[], label: LocalizedText | undefined) => {
    if (!label) return lines
    const without = lines.filter((l) => l.id !== lineId)
    return done ? [...without, { id: lineId, label }] : without
  }
  const next: Steading = {
    ...steading,
    stats,
    resources: addLine(steading.resources, improvement.resource),
    fortifications: addLine(steading.fortifications, improvement.fortification),
    improvements: { ...steading.improvements, [improvement.id]: { ...(steading.improvements[improvement.id] ?? { ticks: [] }), done } },
  }
  // Township: "change Size to town and its Population to +0" (not taken back: the GM says what shrinks).
  if (improvement.id === 'township' && done) {
    next.size = 'town'
    next.stats = { ...next.stats, population: 0 }
  }
  return next
}

/** A new line id. */
export const newLineId = () => (globalThis.crypto?.randomUUID?.() ?? `line-${Date.now()}-${Math.random().toString(36).slice(2)}`)

/** The steading's own file (shared like a character file). */
export const steadingFileFormat = 'stonetop-companion/steading'
export const steadingFileVersion = 1

/** The file's text; `sync` (Phase 11.2) carries the steading's stamps under "steading", so an import merges. */
export function makeSteadingFile(campaignName: string, steading: Steading, sync?: FileSync): string {
  return JSON.stringify({ format: steadingFileFormat, version: steadingFileVersion, exportedAt: new Date().toISOString(), campaign: campaignName, steading, ...(sync ? { sync } : {}) }, null, 2)
}

/** Reads a steading file; undefined when it isn't one. */
export function readSteadingFile(text: string): Steading | undefined {
  return readSteadingFileWithSync(text)?.steading
}

/** Reads a steading file with its stamps (if any) and when it was written; undefined when it isn't one. */
export function readSteadingFileWithSync(text: string): { steading: Steading; sync?: FileSync; exportedAt?: string } | undefined {
  try {
    const data = JSON.parse(text)
    if (data?.format !== steadingFileFormat || typeof data.version !== 'number' || data.version > steadingFileVersion) return undefined
    return { steading: completeSteading(data.steading), sync: readSyncPart(data.sync), exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : undefined }
  } catch {
    return undefined
  }
}
