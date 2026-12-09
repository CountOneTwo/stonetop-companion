// The session notes in reach of the open screen (steps 6.7–6.8): on a player's own character, that
// character's notes; on the campaign screen of a campaign you run (and its characters' sheets), the GM's
// notes of that campaign. Kept in step with the database; changes are saved one after the other.
// Never a player's notes on the GM's side or the other way round (INTERFACE.md C1).
import { createNote, linkEntry, newestFirst, todayText, unlinkEntry, updateNote } from '../core/notes'
import type { Note, NoteOwner } from '../core/model'
import { deleteNote, listCharacterNotes, listGmNotes, saveNote } from '../storage/noteStore'
import { database } from './database'
import { finder } from './finderState.svelte'
import { saving } from './saveStatus.svelte'

type Scope = { campaignId: string; owner: NoteOwner }

class Notes {
  list: Note[] = $state.raw([])
  scope: Scope | undefined = $state.raw()
  /** The note to unfold and scroll to ("Open note", step 6.8); the note list clears it. */
  focus: string | undefined = $state()
  /** The note open in the pop-up, where it was opened, and whether it was just made (step 8.5d). */
  popup: { id: string; x: number; y: number; fresh?: boolean } | undefined = $state()

  /** Opens a note in the pop-up under the element clicked. */
  edit(id: string, from: Element | undefined, fresh = false): void {
    const r = from?.getBoundingClientRect()
    this.popup = { id, x: r ? r.left + r.width / 2 : window.innerWidth / 2, y: r ? r.bottom + 6 : window.innerHeight / 4, fresh }
  }
  /** How the open screen shows its notes (the campaign's Notes tab, the character's Notes tab). */
  opener: (() => void) | undefined

  /** "Open note": the screen shows its notes with this one unfolded. */
  openNote(id: string): void {
    this.focus = id
    // From an entry opened in the finder: the finder closes so the note can be seen.
    finder.open = false
    this.opener?.()
  }
  private holder: object | undefined
  private saving: Promise<void> = Promise.resolve()

  /** A screen opens its notes; call what it returns when it closes. */
  open(scope: Scope): () => void {
    const holder = {}
    this.holder = holder
    this.scope = scope
    this.list = []
    const load = scope.owner.type === 'gm' ? listGmNotes(database, scope.campaignId) : listCharacterNotes(database, scope.owner.characterId)
    load.then((list) => {
      if (this.holder === holder) this.list = list
    }).catch(() => {})
    return () => {
      if (this.holder !== holder) return
      this.holder = undefined
      this.scope = undefined
      this.list = []
      this.popup = undefined
    }
  }

  get sorted(): Note[] {
    return newestFirst(this.list)
  }

  get(id: string | undefined): Note | undefined {
    return id ? this.list.find((n) => n.id === id) : undefined
  }

  /** The notes that link to an entry (INTERFACE.md C1). */
  linkedTo(entryId: string): Note[] {
    return newestFirst(this.list.filter((n) => n.linkedEntryIds.includes(entryId)))
  }

  private put(note: Note): Promise<void> {
    const plain: Note = JSON.parse(JSON.stringify(note))
    this.list = this.list.some((n) => n.id === plain.id) ? this.list.map((n) => (n.id === plain.id ? plain : n)) : [...this.list, plain]
    this.saving = this.saving.then(() => saving('notes', () => saveNote(database, plain))).catch(() => {})
    return this.saving
  }

  /** "+ New session note": today's, titled by the date until you give it one. */
  async create(): Promise<Note | undefined> {
    if (!this.scope) return undefined
    const note = createNote(this.scope.campaignId, this.scope.owner, '', todayText())
    await this.put(note)
    return note
  }

  change(id: string, update: Partial<Pick<Note, 'title' | 'sessionDate' | 'text'>>): Promise<void> {
    const note = this.get(id)
    return note ? this.put(updateNote(note, update)) : Promise.resolve()
  }

  link(id: string, entryId: string): Promise<void> {
    const note = this.get(id)
    return note ? this.put(linkEntry(note, entryId)) : Promise.resolve()
  }

  unlink(id: string, entryId: string): Promise<void> {
    const note = this.get(id)
    return note ? this.put(unlinkEntry(note, entryId)) : Promise.resolve()
  }

  async remove(id: string): Promise<void> {
    this.list = this.list.filter((n) => n.id !== id)
    this.saving = this.saving.then(() => saving('notes', () => deleteNote(database, id))).catch(() => {})
    await this.saving
  }
}

export const notes = new Notes()
