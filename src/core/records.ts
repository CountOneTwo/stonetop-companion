// Checks that data read from a file has the shape the app relies on, so a damaged or hand-edited file
// is refused as a whole before anything is saved (code review 2026-12-09, finding 9). No saving here.
import type { BlockValue, Campaign, Character, Note } from './model'

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'

/** A value a block can hold: ticked, a number, a text, or picked option ids. */
export function isBlockValue(value: unknown): value is BlockValue {
  return typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) || isText(value) || (Array.isArray(value) && value.every(isText))
}

/** A character: ids, name, playbook, values that are block values, inserts and carried items. */
export function isCharacter(value: unknown): value is Character {
  if (!isObject(value)) return false
  const c = value as Partial<Character>
  return (
    isText(c.id) && isText(c.name) && isText(c.playbookId) &&
    isObject(c.values) && Object.values(c.values).every(isBlockValue) &&
    Array.isArray(c.insertIds) && c.insertIds.every(isText) &&
    Array.isArray(c.inventory) && c.inventory.every((item) => isObject(item) && isText(item.id) && isText(item.entryId))
  )
}

/** A note: id, owner (a character's or the GM's), texts and links. */
export function isNote(value: unknown): value is Note {
  if (!isObject(value)) return false
  const n = value as Partial<Note>
  const owner = n.owner as { type?: unknown; characterId?: unknown } | undefined
  return (
    isText(n.id) && isObject(owner) && (owner.type === 'gm' || (owner.type === 'character' && isText(owner.characterId))) &&
    (n.title === undefined || isText(n.title)) && (n.text === undefined || isText(n.text)) &&
    (n.linkedEntryIds === undefined || (Array.isArray(n.linkedEntryIds) && n.linkedEntryIds.every(isText)))
  )
}

/** A note as the app keeps it: the fields an older or hand-made file may lack are filled in. */
export function completeNote(note: Note): Note {
  return { ...note, kind: 'note', title: note.title ?? '', text: note.text ?? '', sessionDate: note.sessionDate ?? '', linkedEntryIds: note.linkedEntryIds ?? [] }
}

/** A campaign: id, name, role; boards and opponents, if there, are lists; the steading, if there, an object. */
export function isCampaign(value: unknown): value is Campaign {
  if (!isObject(value)) return false
  const c = value as Partial<Campaign>
  return (
    isText(c.id) && isText(c.name) && (c.role === 'play' || c.role === 'run') &&
    (c.boards === undefined || Array.isArray(c.boards)) &&
    (c.opponents === undefined || Array.isArray(c.opponents)) &&
    (c.steading === undefined || isObject(c.steading))
  )
}
