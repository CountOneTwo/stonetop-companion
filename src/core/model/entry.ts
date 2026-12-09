// An entry: one piece of game content (docs/DATA_MODEL.md 1).
// Moves, playbooks, inserts, items, arcana, monsters and notes are all entries.
import type { Block } from './blocks'
import type { LocalizedText } from './text'

/** The kinds of entries. More kinds (scene) come with scenario prep. */
export type EntryKind =
  | 'move'
  | 'playbook'
  | 'insert'
  | 'item'
  | 'arcanum'
  | 'monster'
  /** The GM's agenda and principles (GM moves are moves). */
  | 'principle'
  | 'note'
  /** A region or site of Book II, or the GM's own location (step 8.6). */
  | 'place'
  /** A Book II chapter about the world that isn't a place: a god, a people, a power (9.6). */
  | 'lore'

/** Where an entry comes from: one of the books, or the user's own library. */
export type EntrySource =
  | { type: 'book'; book: 'I' | 'II'; page?: number }
  | { type: 'custom' }

export type Entry = {
  /** Stable id, e.g. "move/defy-danger". Never changes once given out. */
  id: string
  kind: EntryKind
  source: EntrySource
  name: LocalizedText
  tags: string[]
  blocks: Block[]
  /** Ids of other entries this one refers to (e.g. a monster's moves). */
  links: string[]
  /** A monster made with monster creation (step 6.5): the answers, so Edit opens the steps again. */
  making?: import('../monsterMaking').MonsterAnswers
  /** A place's pick-or-roll tables on your copy (a library copy; step 8.6): option ids by table id. */
  picks?: Record<string, string[]>
}

/** Builds the reference to one block of one entry, e.g. "move/battle-joy#results". */
export function blockReference(entryId: string, blockId: string): string {
  return `${entryId}#${blockId}`
}
