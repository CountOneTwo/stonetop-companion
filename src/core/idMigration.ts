// Content ids that changed (code review 2026-12-09, finding 3). A character stores what is ticked by
// the book's ids ("insert/initiates-of-danu#afon/line-2" → ["comes-and-goes"]). When a converter fix
// renames or splits an id, saved characters would silently lose those ticks; the renames listed in
// src/content/renamedIds.json are applied when a character is read (from this device or a file), so
// they carry over. tests/content/ids.test.ts fails when an id disappears without an entry here.
import renamed from '../content/renamedIds.json'
import type { BlockValue, Character } from './model'

/** An option of a choice that got a new id, or was split into several (each picked in its place). */
export type OptionRename = { reference: string; from: string; to: string[]; why?: string }
/** A value reference ("entry#block"), or a whole entry id, that got a new name. */
export type ReferenceRename = { from: string; to: string; why?: string }
export type Renames = { options: OptionRename[]; references: ReferenceRename[]; entries: ReferenceRename[] }

export const contentRenames: Renames = renamed as Renames

/** Whether a value key is the reference itself or something stored under it ("ref/…", "ref:text"). */
const under = (key: string, reference: string) => key === reference || key.startsWith(`${reference}/`) || key.startsWith(`${reference}:`)

/** The character with the renamed ids applied, and whether anything changed. */
export function migrateCharacter(character: Character, renames: Renames = contentRenames): { character: Character; changed: boolean } {
  let changed = false
  let values: Record<string, BlockValue> = character.values
  const write = (next: Record<string, BlockValue>) => {
    values = next
    changed = true
  }

  // Whole entries (a playbook, insert, move or item with a new id).
  let { playbookId, insertIds, inventory } = character
  for (const { from, to } of renames.entries) {
    if (playbookId === from) {
      playbookId = to
      changed = true
    }
    if (insertIds.includes(from)) {
      insertIds = [...new Set(insertIds.map((id) => (id === from ? to : id)))]
      changed = true
    }
    if (inventory.some((item) => item.entryId === from)) {
      inventory = inventory.map((item) => (item.entryId === from ? { ...item, entryId: to } : item))
      changed = true
    }
    const prefix = `${from}#`
    if (Object.keys(values).some((key) => key.startsWith(prefix))) {
      write(Object.fromEntries(Object.entries(values).map(([key, value]) => [key.startsWith(prefix) ? `${to}#${key.slice(prefix.length)}` : key, value])))
    }
  }

  // Block references.
  for (const { from, to } of renames.references) {
    if (Object.keys(values).some((key) => under(key, from))) {
      write(Object.fromEntries(Object.entries(values).map(([key, value]) => [under(key, from) ? to + key.slice(from.length) : key, value])))
    }
  }

  // Options of a choice: the pick, and anything stored under the option (its write-in text, its details).
  for (const { reference, from, to } of renames.options) {
    const picked = values[reference]
    if (Array.isArray(picked) && picked.includes(from)) {
      write({ ...values, [reference]: [...new Set(picked.flatMap((id) => (id === from ? to : [id])))] })
    } else if (picked === from) {
      write({ ...values, [reference]: to.length === 1 ? to[0] : to })
    }
    const old = `${reference}/${from}`
    if (to.length && Object.keys(values).some((key) => under(key, old))) {
      write(Object.fromEntries(Object.entries(values).map(([key, value]) => [under(key, old) ? `${reference}/${to[0]}${key.slice(old.length)}` : key, value])))
    }
  }

  return changed ? { character: { ...character, playbookId, insertIds, inventory, values }, changed } : { character, changed }
}
