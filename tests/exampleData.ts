// A small example used by the tests: a campaign with one fully filled-in character.
// Entry ids follow the planned naming ("playbook/the-heavy"); no book text is needed here.
import { addInsert, addInventoryItem, createCharacter, setBlockValue, updateInventoryItem } from '../src/core/characters'
import { createCampaign } from '../src/core/campaigns'
import type { Campaign, Character } from '../src/core/model'

/** A campaign you play in, with Brannoc the Heavy: stats, HP, a debility, moves, an insert, gear. */
export function exampleCampaignWithCharacter(): { campaign: Campaign; character: Character } {
  const campaign = createCampaign('Winter in Stonetop', 'play')
  let character = createCharacter(campaign.id, 'Brannoc', 'playbook/the-heavy')
  const steps: ((current: Character) => Character)[] = [
    (c) => setBlockValue(c, 'playbook/the-heavy#stat-str', 2).character,
    (c) => setBlockValue(c, 'playbook/the-heavy#stat-wis', -1).character,
    (c) => setBlockValue(c, 'playbook/the-heavy#hp', 14).character,
    (c) => setBlockValue(c, 'playbook/the-heavy#debility-dazed', true).character,
    (c) => setBlockValue(c, 'playbook/the-heavy#name-look', 'broad, scarred hands').character,
    (c) => setBlockValue(c, 'playbook/the-heavy#special-possessions', ['smithy', 'weapons-of-war']).character,
    (c) => setBlockValue(c, 'move/battle-joy#taken', true).character,
    (c) => setBlockValue(c, 'move/defend#hold', 2).character,
    (c) => addInsert(c, 'insert/animal-companion').character,
    (c) => setBlockValue(c, 'insert/animal-companion#hp', 6).character,
    (c) => addInventoryItem(c, 'item/battleaxe').character,
  ]
  for (const step of steps) character = step(character)
  character = updateInventoryItem(character, character.inventory[0].id, { equipped: true, usesMarked: 1 }).character
  return { campaign, character }
}
