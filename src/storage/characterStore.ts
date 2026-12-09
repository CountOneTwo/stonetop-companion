// Saving and loading characters. Changes go through applyCharacterChange,
// which saves the character and its change log entry together.
import type { CharacterChange } from '../core/characters'
import type { Change, Character } from '../core/model'
import type { AppDatabase } from './database'
import { migrateCharacter } from '../core/idMigration'

/** A character as read: content ids that changed since it was saved are carried over (core/idMigration.ts). */
const current = (character: Character): Character => migrateCharacter(character).character

/** Saves a whole character (e.g. a new one, or one imported from a file). */
export async function saveCharacter(database: AppDatabase, character: Character): Promise<void> {
  await database.characters.put(character)
}

/** One character, or undefined if it doesn't exist. */
export async function loadCharacter(database: AppDatabase, characterId: string): Promise<Character | undefined> {
  const character = await database.characters.get(characterId)
  return character && current(character)
}

/** All characters of a campaign, sorted by name. */
export async function listCharacters(database: AppDatabase, campaignId: string): Promise<Character[]> {
  const characters = (await database.characters.where('campaignId').equals(campaignId).toArray()).map(current)
  return characters.sort((a, b) => a.name.localeCompare(b.name))
}

/** Saves a changed character and records the change, both or neither. */
export async function applyCharacterChange(database: AppDatabase, result: CharacterChange): Promise<void> {
  await database.transaction('rw', database.characters, database.changes, async () => {
    await database.characters.put(result.character)
    await database.changes.add(result.change)
  })
}

/** The recorded changes of one character, oldest first. */
export async function listCharacterChanges(database: AppDatabase, characterId: string): Promise<Change[]> {
  const changes = await database.changes.where('recordId').equals(characterId).toArray()
  return changes.sort((a, b) => a.at.localeCompare(b.at))
}

/** Deletes a character with its own notes. The screen asks first (INTERFACE.md C0). */
export async function deleteCharacter(database: AppDatabase, characterId: string): Promise<void> {
  await database.transaction('rw', database.characters, database.notes, async () => {
    await database.notes.where('owner.characterId').equals(characterId).delete()
    await database.characters.delete(characterId)
  })
}
