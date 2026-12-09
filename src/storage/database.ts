// The database in the browser (IndexedDB, via the Dexie library).
// It holds everything the user creates; the book content is not stored here (it ships with the app).
import Dexie, { type Table } from 'dexie'
import type { Campaign, Change, Character, Entry, Note } from '../core/model'
import { HybridClock } from '../core/merge'
import type { SyncState } from '../core/syncState'

/** A small setting stored on this device, e.g. the language or a reminder date. */
export type Setting = {
  key: string
  value: unknown
}

export class AppDatabase extends Dexie {
  campaigns!: Table<Campaign, string>
  characters!: Table<Character, string>
  notes!: Table<Note, string>
  /** The user's custom entries, shared across campaigns (INTERFACE.md A0). */
  library!: Table<Entry, string>
  /** The change log (core/model/change.ts). */
  changes!: Table<Change, string>
  settings!: Table<Setting, string>
  /** What merging needs to know per record: its stamps (core/syncState.ts, Phase 11). */
  sync!: Table<SyncState, string>
  /**
   * The clock that stamps changes saved through this connection. The screens give it this device's
   * id and remembered time (ui/database.ts); tests get one of their own.
   */
  clock = new HybridClock({ device: 'd-' + Math.random().toString(36).slice(2, 8), last: 0 })

  constructor(name: string) {
    super(name)
    // Version 1 of the layout. Listed after the id: fields the app looks things up by.
    // A later change to this layout gets a new version number here, never an edit of this one.
    this.version(1).stores({
      campaigns: 'id, name',
      characters: 'id, campaignId',
      notes: 'id, campaignId, owner.characterId',
      library: 'id, kind',
      changes: 'id, at, recordId',
      settings: 'key',
    })
    // Version 2 (step 6.7): notes are entries of kind "note", looked up by the entries they link to
    // (INTERFACE.md C1). Every other table is kept as it is; existing notes get their kind.
    this.version(2)
      .stores({ notes: 'id, campaignId, owner.characterId, *linkedEntryIds' })
      .upgrade((tx) =>
        tx
          .table('notes')
          .toCollection()
          .modify((note: Partial<Note>) => {
            note.kind = 'note'
            if (!Array.isArray(note.linkedEntryIds)) note.linkedEntryIds = []
          }),
      )
    // Version 3 (Phase 11.1): the stamps kept next to each record for merging. Nothing else changes.
    this.version(3).stores({ sync: 'key, recordId' })
  }
}

/** Opens (or creates) a database. Tests use their own names so they never touch real data. */
export function openDatabase(name = 'stonetop-companion'): AppDatabase {
  return new AppDatabase(name)
}
