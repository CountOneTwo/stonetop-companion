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
  /** Sections whose option groups were checked against the book (no more flag). */
  optionGroupsChecked?: string[]
  /** Lines the extraction glued together: the line is split right before this text. */
  splitLinesBefore?: string[]
  /** Lines the extraction broke in two: a line ending with this text gets the next line joined on. */
  joinLinesEndingWith?: string[]
  /** Lists printed as a pattern the player fills in again and again ("choose 1 per tale"). */
  repeats?: RepeatCorrection[]
}

/**
 * Turns some choice blocks into one repeat block. Their options are pooled in order, then cut
 * into the parts below (the extraction glued the lists together).
 */
export type RepeatCorrection = {
  /** Id of the new repeat block; it takes the place of the first choice block. */
  id: string
  /** The choice blocks (by id) whose options are pooled. */
  from: string[]
  /** What one copy is called. */
  itemLabel: string
  parts: RepeatPart[]
  /** A text field at the end of each copy. */
  fillIn?: string
}

export type RepeatPart = {
  /** The part's label; by default the label of the choice block its first option came from. */
  label?: string
  /** How many options it takes from the pool. */
  options: number
  pick: number
  minimumPick?: number
  /** An option followed by its own short list (pick 1): option id → how many of the next options belong to it. */
  nested?: Record<string, number>
  /** Labels as printed, where the extraction lost them: option id → label. ___ marks a blank the player fills in. */
  labels?: Record<string, string>
}

/**
 * Per playbook, by its id-friendly name.
 * Appearance lines are grouped by meaning (age / voice / body / clothing or manner): the source lost
 * the line breaks. Each grouping is flagged on the preview page until checked against the book
 * (optionGroupsChecked; all nine confirmed by the user against the book on 2026-12-05).
 */
export const playbookCorrections: Record<string, PlaybookCorrections> = {
  // Sacred pouch: origin / material / decoration.
  'the-blessed': { optionGroups: { appearance: [3, 3, 5, 3], 'sacred-pouch': [3, 5, 4] }, optionGroupsChecked: ['appearance', 'sacred-pouch'] },
  'the-fox': {
    optionGroups: { appearance: [3, 3, 4, 3] },
    optionGroupsChecked: ['appearance'],
    // Tall tales, checked against the book by the user (2026-12-05): as many tales as the player likes;
    // the divider lines in the source are blanks for the player's own text.
    repeats: [
      {
        id: 'tall-tales',
        from: ['tall-tales-1', 'tall-tales-2'],
        itemLabel: 'Tall tale',
        parts: [
          { options: 13, pick: 1, nested: { 'got-lost-in-choose-1': 6 } },
          {
            options: 9,
            pick: 2,
            minimumPick: 1,
            labels: {
              'running-for-your-life-from': '… running for your life from ___',
              'getting-to-fight-them-for-you': '… getting ___ to fight them for you',
              'getting-to-know-that-fine-looking-fellow-lady-person-couple-but-all-youve-got-left-to-show-for-it-is':
                '… getting to know that fine-looking fellow/lady/person/couple',
            },
          },
          { label: "But all you've got left to show for it is…", options: 5, pick: 5, minimumPick: 1 },
        ],
        fillIn: 'The tale',
      },
    ],
  },
  'the-heavy': { optionGroups: { appearance: [3, 3, 4, 3] }, optionGroupsChecked: ['appearance'] },
  'the-judge': {
    optionGroups: { appearance: [3, 3, 4, 3] },
    optionGroupsChecked: ['appearance'],
    splitLinesBefore: ['Of her true disciples'],
    joinLinesEndingWith: ['<b>Makerglass shield</b>, etched with'],
  },
  'the-lightbearer': { optionGroups: { appearance: [3, 3, 5, 3] }, optionGroupsChecked: ['appearance'] },
  'the-marshal': { optionGroups: { appearance: [3, 3, 3, 3] }, optionGroupsChecked: ['appearance'] },
  'the-ranger': {
    optionGroups: { appearance: [3, 3, 3, 3] },
    optionGroupsChecked: ['appearance'],
    splitLinesBefore: ['Then, answer at least 3'],
  },
  'the-seeker': { optionGroups: { appearance: [3, 3, 3, 4] }, optionGroupsChecked: ['appearance'] },
  'the-would-be-hero': {
    optionGroups: { appearance: [3, 3, 5, 3] },
    optionGroupsChecked: ['appearance'],
    splitLinesBefore: ['What makes you burn', 'You always have the option of Burning Brightly'],
  },
}

/** Shorter block ids for long section names (block ids are stored in characters, so they must stay stable). */
export const sectionIds: Record<string, string> = {
  'place-of-origin-and-name': 'origin',
  'a-history-of-violence': 'history',
}
