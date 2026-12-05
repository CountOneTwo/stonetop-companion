// Which source files the converter uses, and from which fixed version of the source project.
// Source: github.com/Bryan-Legend/stonetop-generator (text CC BY-SA 4.0, by Jeremy Strandberg).
// Pinning a version means the converter always gets the same input; updating is a deliberate step.

export const sourceRepository = 'Bryan-Legend/stonetop-generator'

/** The source project's version (commit) the files are taken from: 2026-11-24. */
export const sourceVersion = 'e89510ba112b452ff2b1b972e833b90891e92918'

/** The playbooks of Book I, by file name (without .txt). */
export const playbookFiles = [
  'the-blessed',
  'the-fox',
  'the-heavy',
  'the-judge',
  'the-lightbearer',
  'the-marshal',
  'the-ranger',
  'the-seeker',
  'the-would-be-hero',
]

/** Chapters with player moves besides the basic and special moves (player-moves.txt). */
export const moveChapterFiles = ['expeditions', 'homefront', 'npcs-followers', 'harm-healing']

/** Inserts laid out like a playbook (Book I, pp. 141–153). The Inventory insert is read by inventory.ts. */
export const insertFiles = ['invocations', 'ghost', 'revenant', 'thrall']

/** Inserts that are follower sheets (followerSheets.ts). */
export const followerSheetFiles = ['initiates-of-danu', 'crew', 'animal-companion', 'followers']

/** The Inventory insert (Book I, p. 142): the general gear, one entry per item (inventory.ts). */
export const inventoryFile = 'inventory'

/** Files to fetch, as paths inside the source project's extracted/ folder. */
export const sourceFiles = [
  ...playbookFiles.map((name) => `book1/${name}.txt`),
  'book1/player-moves.txt',
  ...moveChapterFiles.map((name) => `book1/${name}.txt`),
  ...insertFiles.map((name) => `book1/${name}.txt`),
  ...followerSheetFiles.map((name) => `book1/${name}.txt`),
  `book1/${inventoryFile}.txt`,
]

/** Where the fetched copies are kept in this project. */
export const sourceFolder = 'tools/converter/source'
