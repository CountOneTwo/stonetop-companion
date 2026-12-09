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

/** The arcana of Book II (Appendices C and D), one file each: major-* and minor-* (arcana.ts). */
export const arcanaFiles = [
  'major-azure-hand',
  'major-blackwood-fetishes',
  'major-blood-quenched-sword',
  'major-demonhide-cloak',
  'major-hectumel-codex',
  'major-hungering-maw-of-hlad',
  'major-ineffable-words',
  'major-mindgem',
  'major-norubas-ice-sphere',
  'major-red-scepter',
  'major-redwood-effigy',
  'major-ring-of-daagon',
  'major-rune-laden-scales',
  'major-shield-of-the-wisent-witch',
  'major-staff-of-the-lidless-orb',
  'major-storm-markings',
  'major-twisted-spear',
  'major-whispering-rocks',
  'minor-aalz-galts-sudden-sinkhole',
  'minor-aetherium-spear',
  'minor-baleful-utterance',
  'minor-bittersweet-elixir',
  'minor-bronze-protector',
  'minor-call-of-the-hunt',
  'minor-chimeric-transmogrification',
  'minor-cold-mind-iron-body',
  'minor-convocation-of-the-soil',
  'minor-dancing-wind-spirit',
  'minor-darkwalker-cloak',
  'minor-fear-of-the-flame',
  'minor-fetchs-mask',
  'minor-ffyrnig-tonic',
  'minor-flaming-sword',
  'minor-flying-cloak',
  'minor-goldleaf-cloak',
  'minor-groundskimmer',
  'minor-hand-of-aals-sannan',
  'minor-heliors-shining-ring',
  'minor-horn-of-storms',
  'minor-ice-weaving',
  'minor-impudent-polymorph',
  'minor-laoj-daveths-galvanic-infusion',
  'minor-little-friend',
  'minor-make-pliant-the-stone',
  'minor-mantle-wraiths',
  'minor-moonstone',
  'minor-nerth-serpents-vigor',
  'minor-old-mothers-wine',
  'minor-opening-the-way',
  'minor-peacebond',
  'minor-plaster-of-joining',
  'minor-preserving-runes',
  'minor-revealing-light',
  'minor-runes-of-creation',
  'minor-sanctifying-mark',
  'minor-satchel-of-plenty',
  'minor-searing-touch',
  'minor-shattering-words-of-aalz-childric',
  'minor-shell-game-of-souls',
  'minor-sigil-of-authority',
  'minor-song-of-the-dool-trees',
  'minor-staff-of-magnetism',
  'minor-sublime-words',
  'minor-the-angry-little-god',
  'minor-the-brooms-lullaby',
  'minor-the-drowning-scale',
  'minor-the-eye-opened',
  'minor-the-fiery-veil',
  'minor-the-flesh-is-like-clay',
  'minor-the-green-lords-shade',
  'minor-the-silver-branch',
  'minor-the-six-locks-of-sajua',
  'minor-the-sylvan-web',
  'minor-the-tomb-bogs-mark',
  'minor-thunderbolt-bow',
  'minor-thunderous-bellow',
  'minor-truth-seeds',
  'minor-unliving-chimera',
  'minor-void-elemental',
  'minor-ward-of-still-waters',
  'minor-wishing-candles',
  'minor-witch-bottle',
]

/** Book I, "Running the Game": the GM's agenda, basic GM moves and principles (gm.ts). */
export const gmFile = 'running-the-game'

/** The Book II chapters with monster stat blocks (monsters.ts); the chapter is the monster's region. */
export const monsterFiles = [
  'aratis-the-lawkeeper', 'barrier-pass', 'barrow-builders', 'blackwater-lake', 'crinwin', 'death-and-the-undying', 'fae',
  'ferriers-fen', 'fomoraij', 'forge-lords', 'gordins-delve', 'green-lords', 'helior-the-daybringer', 'hillfolk', 'huffel-peaks',
  'lygos-and-the-south', 'marshedge', 'north-manmarch', 'primordial-powers', 'rime-lords', 'south-manmarch', 'spirits-of-the-wild',
  'stone-lords', 'tempest-lords', 'the-crombil', 'the-dread-river', 'the-flats', 'the-frozen-wastes', 'the-great-wood', 'the-labyrinth',
  'the-pale-hunter', 'the-ruined-tower', 'the-steplands', 'the-stream', 'the-things-below', 'the-whitefang-mountains',
  'three-coven-lake', 'tor-the-rain-maker', 'vor-svetelik',
]

/**
 * The Book II chapters about places (step 8.6, OPEN_QUESTIONS 85; places.ts): the regions of the World's End
 * and the sites in them, one place entry each. Not places: the peoples, powers and creatures (Fae, Forge
 * Lords, Hillfolk, Crinwin, the Crombil, …), the gods, the flora list and the appendices.
 */
export const placeFiles = [
  'the-village-of-stonetop', 'barrier-pass', 'blackwater-lake', 'the-dread-river', 'ferriers-fen', 'the-flats', 'the-foothills',
  'the-frozen-wastes', 'the-golden-oak', 'gordins-delve', 'the-great-wood', 'huffel-peaks', 'the-labyrinth', 'lygos-and-the-south',
  'the-makers-roads', 'marshedge', 'the-maw', 'north-manmarch', 'red-groves', 'the-ruined-tower', 'south-manmarch', 'the-steplands',
  'the-stream', 'three-coven-lake', 'titan-bones', 'ustrina', 'vor-svetelik', 'waystones', 'the-whitefang-mountains',
]

/**
 * The Book II chapters about the world that aren't places (9.6, OPEN_QUESTIONS 85 b, 98 c; lore.ts): the
 * gods, peoples, powers and creatures, one lore entry each. Not the appendices, the flora list or the
 * welcome chapter.
 */
export const loreFiles = [
  'gods-and-religion', 'aratis-the-lawkeeper', 'danu-the-earth-mother', 'helior-the-daybringer', 'tor-the-rain-maker',
  'hillfolk', 'forest-folk', 'fae', 'the-makers', 'barrow-builders',
  'rime-lords', 'stone-lords', 'tempest-lords', 'green-lords', 'forge-lords',
  'primordial-powers', 'spirits-of-the-wild', 'the-things-below', 'death-and-the-undying', 'the-pale-hunter', 'fomoraij', 'crinwin', 'the-crombil',
]

/** Files to fetch, as paths inside the source project's extracted/ folder. */
export const sourceFiles = [...new Set([
  ...playbookFiles.map((name) => `book1/${name}.txt`),
  'book1/player-moves.txt',
  ...moveChapterFiles.map((name) => `book1/${name}.txt`),
  ...insertFiles.map((name) => `book1/${name}.txt`),
  ...followerSheetFiles.map((name) => `book1/${name}.txt`),
  `book1/${inventoryFile}.txt`,
  ...arcanaFiles.map((name) => `book2/${name}.txt`),
  `book1/${gmFile}.txt`,
  ...monsterFiles.map((name) => `book2/${name}.txt`),
  ...placeFiles.map((name) => `book2/${name}.txt`),
  ...loreFiles.map((name) => `book2/${name}.txt`),
])]

/** Where the fetched copies are kept in this project. */
export const sourceFolder = 'tools/converter/source'

/** Where the German translations are kept: the same paths as the English files (step 1.2e). */
export const germanFolder = 'tools/converter/source/de'
