// The GM's reference (step 6.2, INTERFACE.md B2, decided 2026-12-06, the user): the agenda, the
// principles and every kind of GM move from Book I, shown only in campaigns you run (their screen and
// their characters' sheets); everywhere else they are left out, so players never stumble on them.
// On the campaign screen's Reference tab they are a cheat sheet: names per group, tap for the text.
import type { Entry } from './model'

/** The groups, in the book's order, by the tag their entries carry. */
export const gmGroups = ['gm-agenda', 'gm-principle', 'gm-move', 'exploration-gm-move', 'homefront-gm-move', 'threat-move'] as const
export type GmGroup = (typeof gmGroups)[number]

/** Whether an entry is the GM's material. */
export const isGmEntry = (entry: Entry): boolean => entry.tags.some((tag) => (gmGroups as readonly string[]).includes(tag))

/** The GM's material by group, in book order (empty groups left out). */
export function gmReference(entries: Entry[]): { group: GmGroup; entries: Entry[] }[] {
  return gmGroups.map((group) => ({ group, entries: entries.filter((e) => e.tags.includes(group)) })).filter((g) => g.entries.length)
}
