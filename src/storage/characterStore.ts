// Saving and loading characters. Changes go through applyCharacterChange,
// which saves the character and its change log entry together.
import { unloggedActions, type CharacterChange } from '../core/characters'
import type { Change, Character } from '../core/model'
import type { AppDatabase } from './database'
import { migrateCharacter } from '../core/idMigration'
import { markDeleted } from './syncStore'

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

/** Saves a changed character and records the change, both or neither (a tab switch isn't recorded). */
export async function applyCharacterChange(database: AppDatabase, result: CharacterChange): Promise<void> {
  await database.transaction('rw', database.characters, database.changes, async () => {
    await database.characters.put(result.character)
    if (!unloggedActions.has(result.change.action)) await database.changes.add(result.change)
  })
}

/** How many changes are kept per character; older ones are dropped (pruneChangeLog). */
export const changesKept = 2000

/**
 * Keeps the change log from only growing (code review 2026-12-09, finding 10): drops the changes of
 * characters that no longer exist, and all but the newest `keep` of each character. Nothing reads
 * the log yet; sync (SYNC.md 3) will need the recent changes only. Returns how many were dropped.
 */
export async function pruneChangeLog(database: AppDatabase, keep = changesKept): Promise<number> {
  let dropped = 0
  const recordIds = (await database.changes.orderBy('recordId').uniqueKeys()) as string[]
  for (const recordId of recordIds) {
    const changes = database.changes.where('recordId').equals(recordId)
    if (!(await database.characters.get(recordId))) {
      dropped += await changes.delete()
      continue
    }
    const count = await changes.count()
    if (count <= keep) continue
    const oldest = (await changes.toArray()).sort((a, b) => a.at.localeCompare(b.at)).slice(0, count - keep)
    await database.changes.bulkDelete(oldest.map((c) => c.id))
    dropped += oldest.length
  }
  return dropped
}

/** The recorded changes of one character, oldest first. */
export async function listCharacterChanges(database: AppDatabase, characterId: string): Promise<Change[]> {
  const changes = await database.changes.where('recordId').equals(characterId).toArray()
  return changes.sort((a, b) => a.at.localeCompare(b.at))
}

/** Deletes a character with its own notes and its change log. The screen asks first (INTERFACE.md C0). */
export async function deleteCharacter(database: AppDatabase, characterId: string): Promise<void> {
  await database.transaction('rw', [database.characters, database.notes, database.changes, database.sync], async () => {
    const noteIds = (await database.notes.where('owner.characterId').equals(characterId).primaryKeys()) as string[]
    // Deleted stays deleted (decided 2026-12-09): a tombstone for each, so an imported file doesn't bring them back.
    const stamp = database.clock.tick()
    await markDeleted(database, 'character', [characterId], stamp)
    await markDeleted(database, 'note', noteIds, stamp)
    await database.notes.where('owner.characterId').equals(characterId).delete()
    await database.changes.where('recordId').equals(characterId).delete()
    await database.characters.delete(characterId)
  })
}
