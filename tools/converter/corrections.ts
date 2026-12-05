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
}

/** Per playbook, by its id-friendly name. */
export const playbookCorrections: Record<string, PlaybookCorrections> = {
  'the-heavy': {
    // Book I p. 113: age / voice / build / marks.
    optionGroups: { appearance: [3, 3, 4, 3] },
  },
}

/** Shorter block ids for long section names (block ids are stored in characters, so they must stay stable). */
export const sectionIds: Record<string, string> = {
  'place-of-origin-and-name': 'origin',
  'a-history-of-violence': 'history',
}
