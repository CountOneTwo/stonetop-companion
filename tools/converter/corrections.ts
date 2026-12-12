// Hand corrections: facts the source files don't say in a structured way.
// Each one was checked against the book text. Keep this list short; fix the converter where a rule is general.
import type { MonsterCorrections } from './monsters'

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

/**
 * The other player moves, by chapter: where each one ends (like basicMoveBoundaries), and the
 * output file. A move printed in two chapters is taken from the one the book's list of player moves
 * points to (Recover and Make Camp: Expeditions; Convalesce: Harm & Healing, page 249).
 */
export type ChapterMove = {
  name: string
  endsBefore: string
  /** The move has several rolls (Seasons Change: one per season): kept as text only, no trigger, roll or results. */
  rollsAsText?: boolean
  /** The miss goes on in the next paragraph, which starts with this text (Trade & Barter). */
  missContinuesWith?: string
}

export const chapterMoves: { file: string; tag: string; output: string; moves: ChapterMove[] }[] = [
  {
    file: 'book1/player-moves.txt',
    tag: 'special-move',
    output: 'special-moves',
    moves: [
      { name: 'ADVANTAGE/DISADVANTAGE', endsBefore: 'Advantage usually means' },
      { name: 'BURN BRIGHTLY', endsBefore: "PCs can't <b>Level Up</b>" },
      { name: 'END OF SESSION', endsBefore: 'The End of Session move is a ritual' },
      { name: "DEATH'S DOOR", endsBefore: 'This move is discussed in detail on page 245' },
    ],
  },
  {
    file: 'book1/expeditions.txt',
    tag: 'expedition-move',
    output: 'expedition-moves',
    moves: [
      { name: 'CHART A COURSE', endsBefore: 'When the players start talking about leaving town' },
      { name: 'OUTFIT', endsBefore: 'When a player Outfits' },
      { name: 'REQUISITION', endsBefore: 'At the start of play, Stonetop owns' },
      { name: 'HAVE WHAT YOU NEED', endsBefore: 'This move lets the players convert' },
      { name: 'RECOVER', endsBefore: 'Characters will often need to Recover' },
      { name: 'STRUGGLE AS ONE', endsBefore: 'This move triggers when the whole party' },
      { name: 'KEEP COMPANY', endsBefore: 'This move helps to develop characters' },
      { name: 'MAKE CAMP', endsBefore: 'Make Camp happens when the party' },
      { name: 'FORAGE', endsBefore: 'This move represents one' },
      { name: 'RETURN TRIUMPHANT', endsBefore: 'A successful adventure boosts morale' },
    ],
  },
  {
    file: 'book1/homefront.txt',
    tag: 'homefront-move',
    output: 'homefront-moves',
    moves: [
      { name: 'SEASONS CHANGE', endsBefore: 'In winter, the village consumes', rollsAsText: true },
      { name: 'BOLSTER', endsBefore: 'This move happens during downtime' },
      { name: 'DEPLOY', endsBefore: "Sending a steading's people into danger" },
      { name: 'LEVEL UP', endsBefore: 'PCs can\'t Level Up "in the field."' },
      { name: 'MAKE A PLAN', endsBefore: 'Make a Plan is a formal way' },
      { name: 'MEET WITH DISASTER', endsBefore: 'This move triggers when something clearly' },
      { name: 'MUSTER', endsBefore: 'When a PC Musters the village' },
      { name: 'PULL TOGETHER', endsBefore: 'The PCs might have the village Pull Together' },
      {
        name: 'TRADE & BARTER',
        endsBefore: '"Commonly available" items include',
        missContinuesWith: "If you want to acquire/sell it, you'll need to travel",
      },
    ],
  },
  {
    file: 'book1/harm-healing.txt',
    tag: 'homefront-move',
    output: 'homefront-moves',
    moves: [{ name: 'CONVALESCE', endsBefore: 'This move lets the PCs "reset"' }],
  },
  {
    file: 'book1/npcs-followers.txt',
    tag: 'follower-move',
    output: 'follower-moves',
    moves: [
      { name: 'ORDER FOLLOWERS', endsBefore: 'Followers are NPCs' },
      { name: 'STRENGTHEN YOUR BOND', endsBefore: 'Each follower has a cost' },
    ],
  },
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
  /** Option lines the extraction glued together (inserts): the line as printed → the options it holds. */
  splitOptionLines?: Record<string, string[]>
  /** splitOptionLines checked against the book (no more flag). */
  splitOptionLinesChecked?: boolean
  /** Option lines followed by a blank option to write in, which the extraction shows as a divider (inserts). */
  writeInAfter?: string[]
  /** Follower sheets: how many blank lines end a list, by its label, if more than 1 (Crew: 3 under Tags). */
  writeInCounts?: Record<string, number>
  /** Follower sheets: inventory items the source got wrong, by name: the label as printed, and its ○ to mark off. */
  inventoryFixes?: Record<string, { label?: string; uses?: number; prosperityUses?: { base: number; times?: number } }>
  /** Follower sheets: the inventory's lines to write on, missing from the source: the load printed in front of each. */
  inventoryBlankLines?: number[]
  /** Animal Companion: more trait picks for each time a move is taken (Magnificent Specimen: "2 additional options"). */
  traitExtraPicks?: { moveId: string; each: number }
  /** How often a move can be taken, where the book prints more boxes than the source has (move id → boxes). */
  moveTimes?: Record<string, number>
  /** Boxes to mark that the book prints next to a move and the source lost (move id → boxes). */
  moveMarks?: Record<string, number>
  /** Animal Companion: the trait printed ticked for each type (by the type's first word), on top of "Pick N more". */
  preTickedTraits?: Record<string, string>
  /**
   * Follower sheets: a follower's "Pick 1 on each line" options, flattened by the extraction, grouped
   * again by meaning (by follower id); a group with a label is printed after that label ("rites of...").
   */
  lineGroups?: Record<string, (number | { label: string; count: number })[]>
  /** lineGroups checked against the book (no more flag). */
  lineGroupsChecked?: boolean
  /**
   * Follower sheets: a lead-in for each "Pick 1 on each line" line (by follower id, one per line group),
   * in the app's own words (the book prints "Pick 1 on each line" once for all; decided 2026-12-06).
   */
  lineLeads?: Record<string, { en: string; de: string }[]>
  /** Follower sheets: options the extraction cut in two, joined again (the parts in order). */
  joinOptions?: string[][]
  /** Follower sheets: an option's German where the source's German lines split differently. */
  optionGerman?: Record<string, string>
  /** Follower sheets: a typo in an option fixed ("contary" → "contrary"). */
  optionTypos?: Record<string, string>
  /**
   * Text the source garbled, fixed in both languages after the German is added: each pair is an exact
   * piece of text and what it should read; it must be found at least once in the playbook's entries.
   */
  textFixes?: { en: [string, string]; de?: [string, string] }[]
  /** A move's row of circles the source misread: its count and its label as printed (move id → track), set after the German. */
  moveTracks?: Record<string, { maximum: number; label: { en: string; de: string } }>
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
 * Bands the source prints in an order the reader can't take apart (9.6, the lore's local moves): the
 * heads written by hand (checked against Book II), each followed by the move's own bullet list
 * (the German of both: germanByHand.json and the source). The Fae's Treasure Hunt: "on a 7+ … But before you do, on a 10+ pick 1;
 * on a 7-9 pick 3"; the Crinwin's swarm: "pick 1 (on a 10+) or 2 (on a 7-9)".
 */
export const bandListFixes: { entryId: string; resultsId: string; strongHit: string; weakHit: string }[] = [
  {
    entryId: 'lore/fae', resultsId: 'text-236/results',
    strongHit: 'You find someone offering just the thing, and can Haggle for it. But before you do, you must first pick 1',
    weakHit: 'You find someone offering just the thing, and can Haggle for it. But before you do, you must first pick 3',
  },
  {
    entryId: 'lore/crinwin', resultsId: 'text-78/results',
    strongHit: 'You escape the swarm but pick 1',
    weakHit: 'You escape the swarm but pick 2',
  },
]

/**
 * Rolls printed inside a list or an unlock step (9.2, decided 2026-12-08, OQ 94 c; CONTENT_AUDIT finding 23):
 * each gets its own 🎲 on that line. `withFollowing`: its bands go on in the next paragraphs.
 */
export const inlineRollSpots: { entryId: string; blockId: string; withFollowing?: boolean }[] = [
  { entryId: 'move/ghost/poltergeist', blockId: 'text-3' },
  { entryId: 'move/ghost/poltergeist', blockId: 'text-4' },
  { entryId: 'move/shield-of-the-wisent-witch/spirits-of-the-herd', blockId: 'text-7' },
  { entryId: 'move/whispering-rocks/shadow-magic', blockId: 'text-4' },
  { entryId: 'arcanum/ice-weaving', blockId: 'rule-1/text-4' },
  { entryId: 'arcanum/dancing-wind-spirit', blockId: 'text-3', withFollowing: true },
  { entryId: 'arcanum/make-pliant-the-stone', blockId: 'unlock-1' },
  { entryId: 'arcanum/make-pliant-the-stone', blockId: 'rule-1/text-1', withFollowing: true },
]

/**
 * Text the source garbled in any entry (moves, inserts, arcana, monsters), fixed in both languages
 * after the German is added: entry id → exact pieces of text and what they should read. Each must be
 * found in that entry (content audit 2026-12-08).
 */
export const entryTextFixes: Record<string, { en: [string, string]; de?: [string, string] }[]> = {
  // "mark an additional small item/slot (□)" (Book I p. 326): the source lost the box.
  'move/have-what-you-need': [{ en: ['small item/slot ( )', 'small item/slot (□)'], de: ['Feld ( ) anzukreuzen', 'Feld (□) anzukreuzen'] }],
  // "One can benefit from only 1 charm at a time, and it loses its potency after 1 use." (Book I p. 106) closes
  // the move, after "on a 6-, they suffer the harm normally": it holds on every result, it isn't part of the miss
  // (content audit, second pass). Only the results' miss starts with a capital "They".
  'move/the-blessed/amulets-and-talismans': [
    {
      en: ['They suffer the harm normally. One can benefit from only 1 charm at a time, and it loses its potency after 1 use.', 'They suffer the harm normally.'],
      de: ['Erleidet sie den Schaden ganz normal. Man kann von jeweils nur 1 Talisman profitieren, und er verliert nach 1 Anwendung seine Kraft.', 'Erleidet sie den Schaden ganz normal.'],
    },
  ],
  // The book's doubled comma (Book I p. 135), fixed as the user asked (OPEN_QUESTIONS 95, reviewed 2026-12-08).
  'move/the-seeker/deep-insight': [{ en: ['additional question,, not limited', 'additional question, not limited'] }],
  // The card's number ("front 6 back") was glued to the last option (Book II p. 510).
  'arcanum/thunderous-bellow': [{ en: ['Stagger a few steps away from you 6', 'Stagger a few steps away from you'], de: ['Ein paar Schritte von dir wegtaumeln 6', 'Ein paar Schritte von dir wegtaumeln'] }],
  // Ustrina's Brass sphere "(reach, area, ○○○ hours)" and Self-burning lamp "◇, reach, area, ○○○○○ hours, Value 2"
  // (Book II p. 467): the source lost the circles.
  'place/ustrina': [
    { en: ['an orange light (<i>reach</i>, <i>area</i>, hours)', 'an orange light (<i>reach</i>, <i>area</i>, ○○○ hours)'], de: ['Licht (<i>Reichweite</i>, <i>Fläche</i>, Stunden)', 'Licht (<i>Reichweite</i>, <i>Fläche</i>, ○○○ Stunden)'] },
    { en: ['◇, <i>reach</i>, <i>area</i>, hours, Value 2', '◇, <i>reach</i>, <i>area</i>, ○○○○○ hours, Value 2'], de: ['◇, <i>Reichweite</i>, <i>Fläche</i>, Stunden, Wert 2', '◇, <i>Reichweite</i>, <i>Fläche</i>, ○○○○○ Stunden, Wert 2'] },
  ],
  // "… acquire a ◇ pouch of powdered cinnabar (1d4+8 uses, Value 2)" (Book II p. 517): the ◇ stands before the pouch.
  'arcanum/opening-the-way': [
    { en: ['acquire a pouch of powdered cinnabar ◇ (1d4+8 uses', 'acquire a ◇ pouch of powdered cinnabar (1d4+8 uses'], de: ['besorge einen Beutel Zinnoberpulver ◇ (1d4+8', 'besorge einen ◇ Beutel Zinnoberpulver (1d4+8'] },
  ],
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
    // All in the Wrist prints two ammo circles after its name, "○ a few left ○ out" (Book I p. 110); the source
    // put the words in front of the move's text and kept one circle (content audit 2026-12-08).
    textFixes: [
      {
        en: ['<i>a few left</i> ◇ <i>out</i> Any knife', 'Any knife'],
        de: ['<i>ein paar übrig</i> ◇ <i>alle</i> Jedes Messer', 'Jedes Messer'],
      },
    ],
    moveTracks: { 'move/the-fox/all-in-the-wrist': { maximum: 2, label: { en: 'a few left, out', de: 'ein paar übrig, leer' } } },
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
  // The impulse list ends with a line to write in (checked against the book, 2026-12-06).
  thrall: { writeInAfter: ['Shock/terrify/horrify others'] },
  // Strange Appetites: three options on the last line (checked against the book, 2026-12-06).
  revenant: { splitOptionLinesChecked: true, splitOptionLines: { 'bone & marrow rotting meat eyes': ['bone & marrow', 'rotting meat', 'eyes'] } },
  // Follower sheets: lines that hold several options (checked against the book, 2026-12-06: "rites of..."
  // heads 3 more options, e.g. the rite of ecstasy, intoxication or moonlight; the companion traits are separate).
  'initiates-of-danu': {
    splitOptionLinesChecked: true,
    lineGroupsChecked: true,
    splitOptionLines: {
      'unnerving rites of... ecstasy intoxication moonlight': ['unnerving', 'ecstasy', 'intoxication', 'moonlight'],
      'suffers no fools rites of... earth & soil mourning petition': ['suffers no fools', 'earth & soil', 'mourning', 'petition'],
      'tormented rites of... blood fire sacred union': ['tormented', 'blood', 'fire', 'sacred union'],
      'imperious rites of... iron secret naming winter': ['imperious', 'iron', 'secret naming', 'winter'],
    },
    // Split as printed (Book I p. 145, a box before each part; decided 2026-12-08, OQ 94 a, reversing the
    // join of 2026-12-06): Afon "comes and goes / in the Wood / a hut near town", Gwendyl "a big family /
    // has taken you in / lives alone". The German of some lines split differently.
    optionGerman: {
      'just a child': 'noch ein Kind',
      'on the cusp': 'an der Schwelle',
      'comes and goes': 'kommt und geht',
      'in the Wood': 'im Wald',
      'a hut near town': 'eine Hütte nahe dem Dorf',
      'a big family': 'eine große Familie',
      'has taken you in': 'hat dich aufgenommen',
      contrary: 'widerborstig',
    },
    optionTypos: { contary: 'contrary' },
    lineLeads: {
      enfys: [{ en: 'Age', de: 'Alter' }, { en: 'How they came to Danu', de: 'Wie sie zu Danu kamen' }, { en: 'Temperament', de: 'Wesen' }],
      afon: [{ en: 'Where they live', de: 'Wo sie leben' }, { en: 'Manner', de: 'Auftreten' }, { en: 'Their rites', de: 'Ihre Riten' }],
      gwendyl: [{ en: 'Where they live', de: 'Wo sie leben' }, { en: 'Manner', de: 'Auftreten' }, { en: 'Their rites', de: 'Ihre Riten' }],
      olwin: [{ en: 'Your bond', de: 'Eure Verbindung' }, { en: 'Temperament', de: 'Wesen' }, { en: 'Their rites', de: 'Ihre Riten' }],
      seren: [{ en: 'How folk see them', de: 'Wie man sie sieht' }, { en: 'Manner', de: 'Auftreten' }, { en: 'Their rites', de: 'Ihre Riten' }],
    },
    lineGroups: {
      enfys: [3, 3, 4],
      afon: [3, 3, { label: 'rites of...', count: 3 }],
      gwendyl: [3, 4, { label: 'rites of...', count: 3 }],
      olwin: [4, 4, { label: 'rites of...', count: 3 }],
      seren: [4, 3, { label: 'rites of...', count: 3 }],
    },
  },
  // Checked against the book (Book I p. 144, the user's PDF, 2026-12-06): 3 lines under Tags, the
  // inventory's ○ to mark off, and its lines to write on (3 with ◇, 3 with ◇◇).
  crew: {
    writeInCounts: { Tags: 3 },
    inventoryFixes: {
      'Bow & iron arrows': { label: '<b>Bow & iron arrows</b> (<i>near</i>, <i>x</i> piercing, ○ low ammo, ○ all out)', uses: 2 },
      // 2 rows of 3 × 6: 6 uses for each of the crew's half-dozen.
      // "4+Prosperity uses per crew member": follows the Prosperity (decided 2026-12-06).
      Supplies: { uses: 36, prosperityUses: { base: 4, times: 6 } },
    },
    inventoryBlankLines: [1, 1, 1, 2, 2, 2],
  },
  'animal-companion': {
    // Printed ticked (Book I p. 143, the user's PDF, 2026-12-06).
    preTickedTraits: { Bird: 'tiny', Critter: 'tiny', Brute: 'tough', Predator: 'fierce', Steed: 'large' },
    // The Ranger's Magnificent Specimen: "your companion gains 2 additional options of your choice", each time.
    traitExtraPicks: { moveId: 'move/the-ranger/magnificent-specimen', each: 2 },
    splitOptionLinesChecked: true,
    splitOptionLines: {
      '+4 HP +1 armor (agility)': ['+4 HP', '+1 armor (agility)'],
      '+4 HP +1 armor (hide)': ['+4 HP', '+1 armor (hide)'],
      '<i>large</i> (+4 HP, +1 damage, +<i>close</i>) <i>easy-going</i>': ['<i>large</i> (+4 HP, +1 damage, +<i>close</i>)', '<i>easy-going</i>'],
      'Damage is <i>messy</i>, 1 piercing <i>agile climber</i>': ['Damage is <i>messy</i>, 1 piercing', '<i>agile</i>', '<i>climber</i>'],
    },
  },
  'the-heavy': { optionGroups: { appearance: [3, 3, 4, 3] }, optionGroupsChecked: ['appearance'] },
  'the-judge': {
    optionGroups: { appearance: [3, 3, 4, 3] },
    optionGroupsChecked: ['appearance'],
    splitLinesBefore: ['Of her true disciples'],
    joinLinesEndingWith: ['<b>Makerglass shield</b>, etched with'],
  },
  // "… was reincarnated—as you" ends the predecessor list; "You came into your powers… (choose 1)"
  // starts its own list (seen by the user, 2026-12-06).
  'the-lightbearer': { optionGroups: { appearance: [3, 3, 5, 3] }, optionGroupsChecked: ['appearance'], splitLinesBefore: ['You came into your powers', 'See the <b>Invocations</b> insert'] },
  'the-marshal': { optionGroups: { appearance: [3, 3, 3, 3] }, optionGroupsChecked: ['appearance'] },
  'the-ranger': {
    optionGroups: { appearance: [3, 3, 3, 3] },
    optionGroupsChecked: ['appearance'],
    splitLinesBefore: ['Then, answer at least 3'],
    // The composite bow's tags were broken over two lines; one line as printed (Book I p. 131, checked 2026-12-07).
    joinLinesEndingWith: ['<b>Composite bow</b> (<i>far</i>, +1 damage, <i>x</i> piercing;'],
  },
  'the-seeker': {
    // Conduit of Power: "mark 1 box here", printed ☐☐☐ (Book I p. 134, checked 2026-12-07); the source lost the boxes.
    moveMarks: { 'move/the-seeker/conduit-of-power': 3 },
    // Collection: "mark 1 □ or ○ on the front of its insert" (Book I p. 136); the source lost both boxes
    // and left a ◇ at the end (content audit 2026-12-08).
    textFixes: [
      {
        en: ['mark 1 or on the front of its insert.◇', 'mark 1 □ or ○ on the front of its insert.'],
        de: ['kreuze 1 auf der Vorderseite seines Beiblatts an.◇', 'kreuze 1 □ oder ○ auf der Vorderseite seines Beiblatts an.'],
      },
    ],
    optionGroups: { appearance: [3, 3, 3, 4] },
    optionGroupsChecked: ['appearance'],
  },
  'the-would-be-hero': {
    // Versatile is printed with four boxes (Book I p. 139, checked in the rendered page 2026-12-07); the source has three.
    moveTimes: { 'move/the-would-be-hero/versatile': 4 },
    optionGroups: { appearance: [3, 3, 5, 3] },
    optionGroupsChecked: ['appearance'],
    splitLinesBefore: ['What makes you burn', 'You always have the option of Burning Brightly'],
  },
}

/**
 * The Inventory insert (Book I, p. 142): its two columns were glued together by the extraction.
 * Source line (tag and text, as in the file) → the lines it should be, as printed (checked against a
 * photo of the page from the user, 2026-12-06). The page prints three kinds of boxes: ◇ is load,
 * ○ are uses and ammo to mark off (the source turned them into ◇), □ are small items.
 */
export const inventoryLines: Record<string, string[]> = {
  // The end of this sentence landed under "Possessions, items, loot".
  'P\tWhen you <b><i>Outfit</i></b>, mark a number of ◇': ['P\tWhen you <b><i>Outfit</i></b>, mark a number of ◇ below, on specific items or Undefined.'],
  'B\tFor a <b>light load</b> (<i>quick & quiet</i>), mark up to 3': ['B\tFor a <b>light load</b> (<i>quick & quiet</i>), mark up to 3 ◇'],
  'B\tFor a <b>heavy load</b> (<i>noisy, slow, hot, quick to tire</i>': ['B\tFor a <b>heavy load</b> (<i>noisy, slow, hot, quick to tire</i>), mark 7-9 ◇'],
  'P\t), mark 7-9 ◇': [],
  'P\tWhen you <b><i>Have What You Need</i></b>, move ◇ from here to': ['P\tWhen you <b><i>Have What You Need</i></b>, move ◇ from here to ◇ below.'],
  'P\t◇ <b>Even more supplies</b> (4+Prosperity uses ◇◇◇◇◇◇ Use supplies to Recover, Make Camp, or have extra': [
    'P\t◇ <b>Even more supplies</b> (4+Prosperity uses ○○○○○○)',
    'P\tUse supplies to Recover, Make Camp, or have extra <i>small</i> items.',
  ],
  'P\t◇◇ <b>Firewood</b> (enough to last 1 full night, <i>reach</i>, <i>area</i>': ['P\t◇◇ <b>Firewood</b> (enough to last 1 full night, <i>reach</i>, <i>area</i>)'],
  'P\t◇ <b>Bow & iron arrows</b> (<i>near</i>, <i>x</i> piercing, ◇': ['P\t◇ <b>Bow & iron arrows</b> (<i>near</i>, <i>x</i> piercing, ○ low ammo, ○ all out)'],
  'P\t◇ <b>Extra arrows</b> (<i>x</i> piercing, plenty left, low ammo, all out)◇◇': ['P\t◇ <b>Extra arrows</b> (<i>x</i> piercing, ○ plenty left, ○ low ammo, ○ all out)'],
  'P\t◇ <b>Javelins</b>, a few, iron (<i>thrown</i>, <i>x</i> piercing, +1 damage, all out)': ['P\t◇ <b>Javelins</b>, a few, iron (<i>thrown</i>, <i>x</i> piercing, +1 damage, ○ all out)'],
  // "Possessions, items, loot" is followed by lines to write on (inventoryBlankLines), then a field.
  'P\tOther things (animals, kits, stashed items, etc.) below, on specific items or Undefined.': ['WRITE\tOther things (animals, kits, stashed items, etc.)'],
  'P\t◇ below. Fit in a pocket, pouch, or boot.': ['P\tFit in a pocket, pouch, or boot.'],
  'P\tWhen you <b><i>Outfit</i></b>, mark below equal to 4+Prosperity.': ['P\tWhen you <b><i>Outfit</i></b>, mark □ below equal to 4+Prosperity.'],
  'P\t◇ )': [],
  'P\t◇ <b>Undefined</b> <i>small</i> items.': ['P\t<b>Undefined</b> □□□□□□'],
  'P\tWhen you <b><i>Have What You Need</i></b>, move from here to items below, or expend supplies to mark an additional.': [
    'P\tWhen you <b><i>Have What You Need</i></b>, move □ from here to items below, or expend supplies to mark an additional □.',
  ],
  'C\t<b>Sling</b> (<i>near</i>, <i>reload</i>, <i>awkward</i>, ◇ low ammo, all out)◇': ['C\t<b>Sling</b> (<i>near</i>, <i>reload</i>, <i>awkward</i>, ○ low ammo, ○ all out)'],
  'C\t<b>Tinderbox</b> (<i>slow</i>) )': ['C\t<b>Tinderbox</b> (<i>slow</i>)'],
  'C\t<b>Awl Bowstring</b>': ['C\t<b>Awl</b>', 'C\t<b>Bowstring</b>'],
  'C\t<b>Sack</b> (empty) low ammo, all out) <b>Sawdust Tallow</b>': ['C\t<b>Sack</b> (empty)', 'C\t<b>Sawdust</b>', 'C\t<b>Tallow</b>'],
}
export const inventoryLinesChecked = true

/** The Inventory insert's lines to write on, missing from the source: their load each, and the small ones. */
export const inventoryBlankLines = { possessions: [1, 1, 1, 2, 2, 2, 2, 2], smallItems: 8 }

/** Shorter block ids for long section names (block ids are stored in characters, so they must stay stable). */
export const sectionIds: Record<string, string> = {
  'place-of-origin-and-name': 'origin',
  'a-history-of-violence': 'history',
}

/** Monsters the source can't name or type on its own (monsters.ts), by chapter file. Checked in Book II. */
export const monsterCorrections: Record<string, MonsterCorrections> = {
  // p. 234: the stat block's heading is missing in the source.
  hillfolk: { names: ['Hillfolk rider'] },
  // p. 117: printed without an instinct.
  'ferriers-fen': { noInstinct: ['Fen-walker'] },
  // p. 302: no moves; you write them from its purpose, manifestation and powers (the 1d12 tables).
  'primordial-powers': { noMoves: ['Base archon'] },
  // p. 397: the skull icon (undead) is missing in the source.
  'the-stream': { types: { 'The Quiet Twins': 'undead' } },
  // pp. 348–349: the Skittering horror's last move runs on into its description in the source.
  'the-ruined-tower': { splitLinesBefore: ['6 feet long, with segmented bodies'] },
}

/**
 * Treasures (artifacts.ts, 2026-12-12) whose name runs past the first comma: the comma stands between
 * adjectives ("Dried, hallucinogenic mushrooms"). By the start of the line in English: how many commas to
 * pass, in both languages (the German puts its commas in the same places in these lines).
 */
export const treasureCommasInName: Record<string, number> = {
  'Dried, hallucinogenic': 1,
  'A large, clear bottle': 1,
  'A deep, round brass bowl': 1,
  'A severed, three-fingered': 1,
  'A codex of thin, metallic': 1,
  'A pouch of odd, white': 1,
  'A gem of blue, crystallized': 1,
  'Oversized, exquisitely knapped': 1,
}

/** Treasure lines that are a place's feature, not a thing to carry, though not marked immobile. */
export const notTreasures: string[] = ['A tall, thick, gnarled tree', 'An abandoned quarry of pure white stone', 'A twisted elder tree', 'An acre of forest']
