// Which source files the converter uses, and from which fixed version of the source project.
// Source: github.com/Bryan-Legend/stonetop-generator (text CC BY-SA 4.0, by Jeremy Strandberg).
// Pinning a version means the converter always gets the same input; updating is a deliberate step.

export const sourceRepository = 'Bryan-Legend/stonetop-generator'

/** The source project's version (commit) the files are taken from: 2026-11-24. */
export const sourceVersion = 'e89510ba112b452ff2b1b972e833b90891e92918'

/** Files to fetch, as paths inside the source project's extracted/ folder. */
export const sourceFiles = ['book1/the-heavy.txt', 'book1/player-moves.txt']

/** Where the fetched copies are kept in this project. */
export const sourceFolder = 'tools/converter/source'
