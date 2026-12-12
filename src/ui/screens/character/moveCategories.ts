// The move categories of the Moves tab (INTERFACE.md A2): the playbook's moves, each attached
// insert's moves, each held arcanum's moves (step 5.3), then the basic, special, expedition, homefront
// and follower moves.
import type { Character, Entry, InventoryItem, LocalizedText } from '../../../core/model'
import { arcanaHeld, arcanumMoves, shownName } from '../../../core/arcana'
import { listedEntryIds } from '../../../core/sheet'
import { entriesTagged, getEntry } from '../../../content/library'

export type MoveCategory = {
  id: string
  /** A book name (playbook, insert) or the key of an interface text. */
  title: LocalizedText | { textKey: string }
  entryIds: string[]
  /** The character's own moves: taken first, untaken greyed out. */
  own: boolean
  /** An arcanum the character holds: its moves, as far as its hidden side is revealed (ArcanumMoves). */
  arcanum?: { item: InventoryItem; entry: Entry }
}

/** The book's move groups everyone can use, by their tag. */
const sharedGroups = ['basic-move', 'special-move', 'expedition-move', 'homefront-move', 'follower-move']

/** All categories for a character, in the order the Moves tab shows them. */
export function moveCategories(character: Character): MoveCategory[] {
  const playbook = getEntry(character.playbookId)
  const own: MoveCategory[] = [character.playbookId, ...character.insertIds].flatMap((id) => {
    const entry = getEntry(id)
    const entryIds = entry ? listedEntryIds(entry) : []
    return entry && entryIds.length ? [{ id, title: entry.name, entryIds, own: true }] : []
  })
  const arcana: MoveCategory[] = arcanaHeld(character.inventory, getEntry).flatMap(({ item, entry }) => {
    const { rules, moves, more } = arcanumMoves(entry, !!item.revealed, getEntry)
    return rules.length || moves.length || more ? [{ id: `arcanum:${entry.id}`, title: shownName(entry, !!item.revealed), entryIds: moves.map((m) => m.id), own: true, arcanum: { item, entry } }] : []
  })
  const shared = sharedGroups.map((tag) => ({ id: tag, title: { textKey: `moves.group.${tag}` }, entryIds: entriesTagged(tag).map((e) => e.id), own: false }))
  return playbook ? [...own, ...arcana, ...shared] : shared
}

/**
 * The categories a new character's Moves tab shows in Names only (step 10.1, decided 2026-12-09): the
 * moves everyone has, which a player rereads least. The playbook's and the inserts' stay in full.
 */
export const namesOnlyAtStart = ['basic-move', 'special-move', 'expedition-move']
