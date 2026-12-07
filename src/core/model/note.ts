// A note: a player's session note or the GM's campaign note (INTERFACE.md A2c, C1).

/** Who a note belongs to: a character (player note) or the GM of the campaign. */
export type NoteOwner = { type: 'character'; characterId: string } | { type: 'gm' }

export type Note = {
  id: string
  /** Notes are entries of their own kind (DATA_MODEL.md 1), so they fit links and the later scenario graph. */
  kind: 'note'
  campaignId: string
  owner: NoteOwner
  title: string
  /** The session date, e.g. "2026-11-28". */
  sessionDate: string
  text: string
  /** Ids of entries this note is linked to (INTERFACE.md C1). */
  linkedEntryIds: string[]
  createdAt: string
  updatedAt: string
}
