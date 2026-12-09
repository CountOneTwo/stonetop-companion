// A change: one small edit, recorded as it happens ("HP set to 14").
// Kept in a change log on the device, for later sync (SYNC.md 3) to build on. Nothing reads it yet:
// Undo (INTERFACE.md C0) keeps what it needs itself. Tab switches aren't logged, and the log is
// trimmed (storage/characterStore.ts pruneChangeLog; code review 2026-12-09, findings 10 and 13).

export type ChangedRecordType = 'campaign' | 'character' | 'note' | 'entry'

export type Change = {
  id: string
  /** When it happened, ISO text. */
  at: string
  recordType: ChangedRecordType
  recordId: string
  /** What was done, e.g. "set-value", "add-insert", "equip-item". */
  action: string
  /** Which part was changed, e.g. a block reference or an inventory item id. */
  path: string
  /** The value before and after, so the change can be undone. */
  before: unknown
  after: unknown
}
