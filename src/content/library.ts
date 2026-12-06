// The book content the app ships with, as one lookup (CONTENT.md 3: the app only reads these files).
// Loaded once when the app starts; never changed by the app.
import type { Entry } from '../core/model'

type ContentFile = { entries: Entry[] }

// Every content file of Book I and Book II, read when the app is built.
const files = import.meta.glob<ContentFile>('./book*/*.json', { eager: true, import: 'default' })

/** Every book entry by id. */
export const bookEntries: Map<string, Entry> = new Map(
  Object.values(files).flatMap((file) => file.entries.map((entry) => [entry.id, entry] as const)),
)

/** One entry, or undefined if there is none with that id. */
export function getEntry(id: string): Entry | undefined {
  return bookEntries.get(id)
}

/** All entries of one kind, in file order. */
export function entriesOfKind(kind: Entry['kind']): Entry[] {
  return [...bookEntries.values()].filter((entry) => entry.kind === kind)
}

/** All entries with a tag, in file order. */
export function entriesTagged(tag: string): Entry[] {
  return [...bookEntries.values()].filter((entry) => entry.tags.includes(tag))
}

/** The nine playbooks, sorted by name. */
export const playbooks: Entry[] = entriesOfKind('playbook').sort((a, b) => a.name.en.localeCompare(b.name.en))

/** The Inventory insert: every character uses it, so the Gear tab always shows it (GEAR.md). */
export const inventoryInsertId = 'insert/inventory'

/** The inserts a character can attach (all but the Inventory, which every character has). */
export const attachableInserts: Entry[] = entriesOfKind('insert').filter((entry) => entry.id !== inventoryInsertId)
