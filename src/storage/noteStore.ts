// Saving and loading notes (session notes of players, campaign notes of the GM).
import type { Note } from '../core/model'
import type { AppDatabase } from './database'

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

/** Deletes a note. */
export async function deleteNote(database: AppDatabase, noteId: string): Promise<void> {
  await database.notes.delete(noteId)
}
