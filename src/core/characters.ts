// Rules for creating and changing a character.
// Every function returns the changed character (a new object; the old one stays as it was)
// together with a Change describing what happened, for the change log (core/model/change.ts).
// No saving here: storage/ writes both. That keeps these rules testable on their own.
import { newId, nextChangeTimeText, nowText } from './ids'
import type { BlockValue, Change, Character, CharacterTab, InventoryItem } from './model'

/** The result of every change: the new character and the recorded change. */
export type CharacterChange = {
  character: Character
  change: Change
}

/** Creates a new, empty character with a playbook in a campaign. */
export function createCharacter(campaignId: string, name: string, playbookId: string): Character {
  const now = nowText()
  return {
    id: newId(),
    campaignId,
    name,
    playbookId,
    insertIds: [],
    values: {},
    inventory: [],
    lastTab: 'sheet',
    createdAt: now,
    updatedAt: now,
  }
}

/** The playbook's own name field ("I am called…"), which always shows the character's name. */
export function nameFieldReference(character: Pick<Character, 'playbookId'>): string {
  return `${character.playbookId}#name`
}

/**
 * Creates a new character and writes its name into the playbook's name field too. `guided`: it starts
 * at the first step of the step-by-step creation (step 4.2); the name may then still be empty.
 */
export function newCharacter(campaignId: string, name: string, playbookId: string, guided = false): Character {
  const character = createCharacter(campaignId, name, playbookId)
  return { ...character, values: name ? { [nameFieldReference(character)]: name } : {}, ...(guided ? { creationStep: 0 } : {}) }
}

/**
 * Copies a character: everything ticked, filled in and carried, under a new id and name
 * (INTERFACE.md A1, "duplicate"). Carried items get new ids too, so the copies stay apart.
 */
export function duplicateCharacter(character: Character, name: string): Character {
  const now = nowText()
  return {
    ...structuredClone(character),
    id: newId(),
    name,
    values: { ...structuredClone(character.values), [nameFieldReference(character)]: name },
    inventory: character.inventory.map((item) => ({ ...item, id: newId() })),
    createdAt: now,
    updatedAt: now,
  }
}

/**
 * Sets a value. Writing into the playbook's name field also renames the character, so the name
 * on the start screen and on the sheet stay the same. Returns every change made.
 */
export function setValueKeepingName(character: Character, reference: string, value: BlockValue | undefined): CharacterChange[] {
  const first = setBlockValue(character, reference, value)
  if (reference !== nameFieldReference(character) || typeof value !== 'string' || !value.trim() || value === character.name) return [first]
  return [first, renameCharacter(first.character, value.trim())]
}

/** Builds the change record and the updated character in one go. */
function recordChange(
  before: Character,
  after: Omit<Character, 'updatedAt'>,
  action: string,
  path: string,
  oldValue: unknown,
  newValue: unknown,
): CharacterChange {
  const at = nextChangeTimeText()
  return {
    character: { ...after, updatedAt: at },
    change: {
      id: newId(),
      at,
      recordType: 'character',
      recordId: before.id,
      action,
      path,
      before: oldValue,
      after: newValue,
    },
  }
}

/** Ticks, fills in or counts one block ("entryId#blockId"). Undefined clears it. */
export function setBlockValue(
  character: Character,
  reference: string,
  value: BlockValue | undefined,
): CharacterChange {
  const values = { ...character.values }
  if (value === undefined) delete values[reference]
  else values[reference] = value
  return recordChange(character, { ...character, values }, 'set-value', reference, character.values[reference], value)
}

/** Renames the character. */
export function renameCharacter(character: Character, name: string): CharacterChange {
  return recordChange(character, { ...character, name }, 'rename', 'name', character.name, name)
}

/** Attaches an insert. Attaching one that's already there changes nothing but is still recorded. */
export function addInsert(character: Character, insertId: string): CharacterChange {
  const insertIds = character.insertIds.includes(insertId) ? character.insertIds : [...character.insertIds, insertId]
  return recordChange(character, { ...character, insertIds }, 'add-insert', insertId, character.insertIds, insertIds)
}

/** Removes an insert. Its ticked values stay stored, so adding it back restores them. */
export function removeInsert(character: Character, insertId: string): CharacterChange {
  const insertIds = character.insertIds.filter((id) => id !== insertId)
  return recordChange(character, { ...character, insertIds }, 'remove-insert', insertId, character.insertIds, insertIds)
}

/** Adds a carried copy of an item or arcanum to the inventory (an arcanum: kept on the character, maybe already revealed). */
export function addInventoryItem(character: Character, entryId: string, start: Partial<Pick<InventoryItem, 'equipped' | 'revealed'>> = {}): CharacterChange {
  const item: InventoryItem = { id: newId(), entryId, equipped: false, usesMarked: 0, ...start }
  const inventory = [...character.inventory, item]
  return recordChange(character, { ...character, inventory }, 'add-item', item.id, undefined, item)
}

/** Removes a carried item from the inventory. */
export function removeInventoryItem(character: Character, itemId: string): CharacterChange {
  const removed = character.inventory.find((item) => item.id === itemId)
  const inventory = character.inventory.filter((item) => item.id !== itemId)
  return recordChange(character, { ...character, inventory }, 'remove-item', itemId, removed, undefined)
}

/** Changes one carried item: equipped (an arcanum: kept on the character) or not, how many uses are marked, an arcanum revealed. */
export function updateInventoryItem(
  character: Character,
  itemId: string,
  update: Partial<Pick<InventoryItem, 'equipped' | 'usesMarked' | 'revealed'>>,
): CharacterChange {
  const before = character.inventory.find((item) => item.id === itemId)
  if (!before) throw new Error(`No inventory item ${itemId} on character ${character.id}`)
  const after = { ...before, ...update }
  const inventory = character.inventory.map((item) => (item.id === itemId ? after : item))
  return recordChange(character, { ...character, inventory }, 'update-item', itemId, before, after)
}

/** Moves the step-by-step creation to a step; undefined finishes it (the full sheet from then on). */
export function setCreationStep(character: Character, step: number | undefined): CharacterChange {
  const { creationStep: _, ...rest } = character
  return recordChange(character, step === undefined ? rest : { ...rest, creationStep: step }, 'set-creation-step', 'creationStep', character.creationStep, step)
}

/**
 * Changes that are saved but not written to the change log: which tab is open is a view choice, and
 * logging every tab switch only filled the log (code review 2026-12-09, finding 10).
 */
export const unloggedActions: ReadonlySet<string> = new Set(['set-tab'])

/** Remembers which tab was open last (INTERFACE.md A2). Not logged (unloggedActions). */
export function setLastTab(character: Character, tab: CharacterTab): CharacterChange {
  return recordChange(character, { ...character, lastTab: tab }, 'set-tab', 'lastTab', character.lastTab, tab)
}
