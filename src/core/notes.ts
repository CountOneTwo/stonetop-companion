// Rules for creating and changing notes. No saving here (that's storage/noteStore.ts).
// Session notes (step 6.7, decided 2026-12-06, the user): plain text, a title (the date unless you give
// one) and text with line breaks. A player's notes are theirs alone (on the Story tab, never in a
// character file); the GM's are on the campaign screen's Notes tab, never in a file for players.
import { newId, nowText } from './ids'
import type { Note, NoteOwner } from './model'

/** Creates a new note for a session date (e.g. "2026-11-28"). */
export function createNote(campaignId: string, owner: NoteOwner, title: string, sessionDate: string): Note {
  const now = nowText()
  return { id: newId(), kind: 'note', campaignId, owner, title, sessionDate, text: '', linkedEntryIds: [], createdAt: now, updatedAt: now }
}

/** Today as a session date, in this device's time ("2026-12-07"). */
export function todayText(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Newest session first; on the same day, the one written last first. */
export function newestFirst(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.createdAt.localeCompare(a.createdAt))
}

/** The title to show: the one given, else the session date. */
export const noteTitle = (note: Pick<Note, 'title' | 'sessionDate'>): string => note.title.trim() || note.sessionDate

/** Changes a note's title, date or text. */
export function updateNote(note: Note, update: Partial<Pick<Note, 'title' | 'sessionDate' | 'text'>>): Note {
  return { ...note, ...update, updatedAt: nowText() }
}

/**
 * What a note can link to (INTERFACE.md C1; characters, board cards and other notes decided 2026-12-07,
 * the user). Kept in the note's `linkedEntryIds` as keys: an entry by its id ("move/…"), the others
 * with a prefix ("character:<id>", "card:<board id>:<card id>", "note:<id>"), so one lookup finds the
 * notes linked to anything.
 */
export type LinkTarget = { kind: 'entry'; id: string } | { kind: 'character'; id: string } | { kind: 'card'; boardId: string; cardId: string } | { kind: 'note'; id: string }

export function linkKey(target: LinkTarget): string {
  if (target.kind === 'entry') return target.id
  if (target.kind === 'card') return `card:${target.boardId}:${target.cardId}`
  return `${target.kind}:${target.id}`
}

export function linkTarget(key: string): LinkTarget {
  const [kind, a, b] = key.split(':')
  if (kind === 'character' && a) return { kind: 'character', id: a }
  if (kind === 'note' && a) return { kind: 'note', id: a }
  if (kind === 'card' && a && b) return { kind: 'card', boardId: a, cardId: b }
  return { kind: 'entry', id: key }
}

/** The entries (not characters, cards or notes) a note links to. */
export const linkedEntries = (note: Note): string[] => note.linkedEntryIds.filter((key) => linkTarget(key).kind === 'entry')

/** Links an entry to a note (INTERFACE.md C1). Linking twice keeps one link. */
export function linkEntry(note: Note, entryId: string): Note {
  if (note.linkedEntryIds.includes(entryId)) return note
  return { ...note, linkedEntryIds: [...note.linkedEntryIds, entryId], updatedAt: nowText() }
}

/** Removes a link from a note. */
export function unlinkEntry(note: Note, entryId: string): Note {
  return { ...note, linkedEntryIds: note.linkedEntryIds.filter((id) => id !== entryId), updatedAt: nowText() }
}
