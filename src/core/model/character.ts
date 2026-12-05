// A character (docs/DATA_MODEL.md 3). It doesn't copy any book text:
// it stores which entries it uses and what's ticked, filled in or counted.

/** The value stored for one block: ticked, a number, a text, or the picked option ids. */
export type BlockValue = boolean | number | string | string[]

/** The character's tabs (INTERFACE.md A2). */
export type CharacterTab = 'playbook' | 'sheet' | 'moves' | 'gear' | 'inserts' | 'story'

/** One item the character carries. The same book item can be carried twice. */
export type InventoryItem = {
  /** Id of this carried copy. */
  id: string
  /** Id of the item/arcanum entry. */
  entryId: string
  equipped: boolean
  /** How many use boxes (◇) are marked. */
  usesMarked: number
}

export type Character = {
  id: string
  campaignId: string
  name: string
  /** Id of the playbook entry, e.g. "playbook/the-heavy". */
  playbookId: string
  /** Ids of attached insert entries. */
  insertIds: string[]
  /**
   * Everything ticked, filled in or counted, by block reference
   * ("entryId#blockId", see blockReference in entry.ts).
   */
  values: Record<string, BlockValue>
  inventory: InventoryItem[]
  /** The tab that was open last time (INTERFACE.md A2). */
  lastTab: CharacterTab
  createdAt: string
  updatedAt: string
}
