// The book content the app ships with, as one lookup (CONTENT.md 3: the app only reads these files).
// Loaded once when the app starts; never changed by the app. Your library's custom entries (step 5.4)
// join the same lookup: ui/customLibrary.svelte.ts loads them when the app starts and keeps them current.
import type { Entry } from '../core/model'
import { bookGearEntries } from '../core/bookGear'

type ContentFile = { entries: Entry[]; attribution?: { source?: string } }

// Every content file of Book I and Book II, read when the app is built.
const files = import.meta.glob<ContentFile>('./book*/*.json', { eager: true, import: 'default' })

/** Every book entry by id. */
export const bookEntries: Map<string, Entry> = new Map(
  Object.values(files).flatMap((file) => file.entries.map((entry) => [entry.id, entry] as const)),
)

/** The content version: the source project's commit the files were converted from (short). */
export const contentVersion: string =
  Object.values(files)
    .map((file) => /version ([0-9a-f]{7})/.exec(file.attribution?.source ?? '')?.[1])
    .find((v) => v !== undefined) ?? 'unknown'

/**
 * The books' gear printed only in a playbook's or insert's choices (the Sword, the Crew's gear), as item
 * entries of their own, so the finder finds them (core/bookGear.ts). Not in `bookEntries`: the sheets
 * and the item editor read those choices themselves.
 */
export const bookGear: Map<string, Entry> = new Map(bookGearEntries([...bookEntries.values()]).map((entry) => [entry.id, entry] as const))

/** Your library's custom entries by id (filled by ui/customLibrary.svelte.ts). */
export const customEntries: Map<string, Entry> = new Map()

/** Book entries (with the gear from the playbooks), then your custom ones. */
export const allEntries = (): Entry[] => [...bookEntries.values(), ...bookGear.values(), ...customEntries.values()]

/** One entry (book or custom), or undefined if there is none with that id. */
export function getEntry(id: string): Entry | undefined {
  return bookEntries.get(id) ?? bookGear.get(id) ?? customEntries.get(id)
}

/** All entries of one kind, book ones in file order, then custom ones. */
export function entriesOfKind(kind: Entry['kind']): Entry[] {
  return allEntries().filter((entry) => entry.kind === kind)
}

/** All entries with a tag, book ones in file order, then custom ones. */
export function entriesTagged(tag: string): Entry[] {
  return allEntries().filter((entry) => entry.tags.includes(tag))
}

/** The nine playbooks, sorted by name. */
export const playbooks: Entry[] = [...bookEntries.values()].filter((e) => e.kind === 'playbook').sort((a, b) => a.name.en.localeCompare(b.name.en))

/** The Inventory insert: every character uses it, so the Gear tab always shows it (GEAR.md). */
export const inventoryInsertId = 'insert/inventory'

/** The inserts a character can attach (all but the Inventory, which every character has). */
export const attachableInserts: Entry[] = [...bookEntries.values()].filter((e) => e.kind === 'insert').filter((entry) => entry.id !== inventoryInsertId)
