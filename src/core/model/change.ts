// A change: one small edit, recorded as it happens ("HP set to 14").
// Kept in a change log on the device. It's what undo (INTERFACE.md C0) and
// later sync (SYNC.md 3) build on.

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
