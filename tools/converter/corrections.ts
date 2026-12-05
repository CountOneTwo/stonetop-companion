// Hand corrections: facts the source files don't say in a structured way.
// Each one was checked against the book text. Keep this list short; fix the converter where a rule is general.

/**
 * The basic moves chapter mixes the move text with advice for the GM. Each basic move ends
 * right before the line (or the part of a line) given here.
 */
export const basicMoveBoundaries: { name: string; endsBefore: string }[] = [
  { name: 'DEFY DANGER', endsBefore: "If a PC's action could trigger" },
  { name: 'AID', endsBefore: 'Invoke this move when one PC' },
  { name: 'CLASH', endsBefore: 'This move covers an exchange' },
  { name: 'DEFEND', endsBefore: 'This move can trigger proactively' },
  // The extraction glued the GM text onto the move's last bullet; it is cut off there.
  { name: 'INTERFERE', endsBefore: 'Invoke this move when a PC acts' },
  { name: 'KNOW THINGS', endsBefore: 'When a player asks you what/if' },
  { name: 'LET FLY', endsBefore: 'What counts as an "easy" shot' },
  { name: 'PERSUADE (vs. NPCs)', endsBefore: 'This version of Persuade triggers' },
  { name: 'PERSUADE (vs. PCs)', endsBefore: 'When one PC wants another PC' },
  { name: 'SEEK INSIGHT', endsBefore: 'Seek Insight triggers when' },
]

export type PlaybookCorrections = {
  /**
   * Sections printed as several short lines ("choose 1 on each line") that the extraction
   * flattened into one list: how many options each line has.
   */
  optionGroups?: Record<string, number[]>
  /** Lines the extraction glued together: the line is split right before this text. */
  splitLinesBefore?: string[]
  /** Lines the extraction broke in two: a line ending with this text gets the next line joined on. */
  joinLinesEndingWith?: string[]
}

/**
 * Per playbook, by its id-friendly name.
 * Appearance lines are grouped by meaning (age / voice / body / clothing or manner): the source lost
 * the line breaks. Each grouping is flagged on the preview page until checked against the book.
 */
export const playbookCorrections: Record<string, PlaybookCorrections> = {
  // Sacred pouch: origin / material / decoration.
  'the-blessed': { optionGroups: { appearance: [3, 3, 5, 3], 'sacred-pouch': [3, 5, 4] } },
  'the-fox': { optionGroups: { appearance: [3, 3, 4, 3] } },
  'the-heavy': { optionGroups: { appearance: [3, 3, 4, 3] } },
  'the-judge': {
    optionGroups: { appearance: [3, 3, 4, 3] },
    splitLinesBefore: ['Of her true disciples'],
    joinLinesEndingWith: ['<b>Makerglass shield</b>, etched with'],
  },
  'the-lightbearer': { optionGroups: { appearance: [3, 3, 5, 3] } },
  'the-marshal': { optionGroups: { appearance: [3, 3, 3, 3] } },
  // Least certain: "shaggy" could belong to the body line or the grooming line.
  'the-ranger': {
    optionGroups: { appearance: [3, 3, 3, 3] },
    splitLinesBefore: ['Then, answer at least 3'],
  },
  'the-seeker': { optionGroups: { appearance: [3, 3, 3, 4] } },
  'the-would-be-hero': {
    optionGroups: { appearance: [3, 3, 5, 3] },
    splitLinesBefore: ['What makes you burn', 'You always have the option of Burning Brightly'],
  },
}

/** Shorter block ids for long section names (block ids are stored in characters, so they must stay stable). */
export const sectionIds: Record<string, string> = {
  'place-of-origin-and-name': 'origin',
  'a-history-of-violence': 'history',
}
