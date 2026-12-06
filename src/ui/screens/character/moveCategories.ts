// The move categories of the Moves tab (INTERFACE.md A2): the playbook's moves, each attached
// insert's moves, then the basic, special, expedition, homefront and follower moves.
import type { Character, LocalizedText } from '../../../core/model'
import { listedEntryIds } from '../../../core/sheet'
import { entriesTagged, getEntry } from '../../../content/library'

export type MoveCategory = {
  id: string
  /** A book name (playbook, insert) or the key of an interface text. */
  title: LocalizedText | { textKey: string }
  entryIds: string[]
  /** The character's own moves: taken first, untaken greyed out. */
  own: boolean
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
  const shared = sharedGroups.map((tag) => ({ id: tag, title: { textKey: `moves.group.${tag}` }, entryIds: entriesTagged(tag).map((e) => e.id), own: false }))
  return playbook ? [...own, ...shared] : shared
}
