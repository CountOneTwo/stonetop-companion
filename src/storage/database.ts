// The database in the browser (IndexedDB, via the Dexie library).
// It holds everything the user creates; the book content is not stored here (it ships with the app).
import Dexie, { type Table } from 'dexie'
import type { Campaign, Change, Character, Entry, Note } from '../core/model'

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
  }
}

/** Opens (or creates) a database. Tests use their own names so they never touch real data. */
export function openDatabase(name = 'stonetop-companion'): AppDatabase {
  return new AppDatabase(name)
}
