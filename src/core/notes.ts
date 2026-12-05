// Rules for creating and changing notes. No saving here (that's storage/noteStore.ts).
import { newId, nowText } from './ids'
import type { Note, NoteOwner } from './model'

/** Creates a new note for a session date (e.g. "2026-11-28"). */
export function createNote(campaignId: string, owner: NoteOwner, title: string, sessionDate: string): Note {
  const now = nowText()
  return { id: newId(), campaignId, owner, title, sessionDate, text: '', linkedEntryIds: [], createdAt: now, updatedAt: now }
}

/** Changes a note's title, date or text. */
export function updateNote(note: Note, update: Partial<Pick<Note, 'title' | 'sessionDate' | 'text'>>): Note {
  return { ...note, ...update, updatedAt: nowText() }
}

/** Links an entry to a note (INTERFACE.md C1). Linking twice keeps one link. */
export function linkEntry(note: Note, entryId: string): Note {
  if (note.linkedEntryIds.includes(entryId)) return note
  return { ...note, linkedEntryIds: [...note.linkedEntryIds, entryId], updatedAt: nowText() }
}

/** Removes a link from a note. */
export function unlinkEntry(note: Note, entryId: string): Note {
  return { ...note, linkedEntryIds: note.linkedEntryIds.filter((id) => id !== entryId), updatedAt: nowText() }
}
