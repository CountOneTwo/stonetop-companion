// Saving and loading notes (session notes of players, campaign notes of the GM).
import type { Note } from '../core/model'
import type { AppDatabase } from './database'
import { markDeleted } from './syncStore'

/** Saves a new or changed note. */
export async function saveNote(database: AppDatabase, note: Note): Promise<void> {
  await database.notes.put(note)
}

/** A character's own notes, newest session first. */
export async function listCharacterNotes(database: AppDatabase, characterId: string): Promise<Note[]> {
  const notes = await database.notes.where('owner.characterId').equals(characterId).toArray()
  return notes.sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))
}

/** The GM's notes of a campaign, newest session first. */
export async function listGmNotes(database: AppDatabase, campaignId: string): Promise<Note[]> {
  const notes = await database.notes.where('campaignId').equals(campaignId).toArray()
  return notes.filter((note) => note.owner.type === 'gm').sort((a, b) => b.sessionDate.localeCompare(a.sessionDate))
}

/** One note, or undefined. */
export async function loadNote(database: AppDatabase, noteId: string): Promise<Note | undefined> {
  return database.notes.get(noteId)
}

/** The notes linked to an entry (INTERFACE.md C1), any owner: the screen keeps to the ones it may show. */
export async function notesLinkedTo(database: AppDatabase, entryId: string): Promise<Note[]> {
  return database.notes.where('linkedEntryIds').equals(entryId).toArray()
}

/** Deletes a note. */
export async function deleteNote(database: AppDatabase, noteId: string): Promise<void> {
  await database.transaction('rw', database.notes, database.sync, async () => {
    // Deleted stays deleted (decided 2026-12-09): a tombstone, so an imported file doesn't bring it back.
    await markDeleted(database, 'note', [noteId], database.clock.tick())
    await database.notes.delete(noteId)
  })
}
