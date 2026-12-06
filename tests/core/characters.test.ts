// Checks the rules for changing a character (src/core/characters.ts).
import { describe, expect, it } from 'vitest'
import {
  addInsert,
  addInventoryItem,
  createCharacter,
  duplicateCharacter,
  newCharacter,
  removeInsert,
  removeInventoryItem,
  renameCharacter,
  setBlockValue,
  setLastTab,
  setValueKeepingName,
  updateInventoryItem,
} from '../../src/core/characters'

const campaignId = 'campaign-1'

describe('creating a character', () => {
  it('starts empty, on the Sheet tab, with its playbook', () => {
    const character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    expect(character.name).toBe('Brannoc')
    expect(character.playbookId).toBe('playbook/the-heavy')
    expect(character.values).toEqual({})
    expect(character.insertIds).toEqual([])
    expect(character.inventory).toEqual([])
    expect(character.lastTab).toBe('sheet')
    expect(character.id).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('gives every character its own id', () => {
    const first = createCharacter(campaignId, 'A', 'playbook/the-heavy')
    const second = createCharacter(campaignId, 'B', 'playbook/the-heavy')
    expect(first.id).not.toBe(second.id)
  })
})

describe('setting values', () => {
  it('stores ticks, numbers, texts and picks by block reference', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = setBlockValue(character, 'playbook/the-heavy#debility-dazed', true).character
    character = setBlockValue(character, 'playbook/the-heavy#hp', 14).character
    character = setBlockValue(character, 'playbook/the-heavy#look', 'scarred').character
    character = setBlockValue(character, 'playbook/the-heavy#possessions', ['smithy']).character
    expect(character.values).toEqual({
      'playbook/the-heavy#debility-dazed': true,
      'playbook/the-heavy#hp': 14,
      'playbook/the-heavy#look': 'scarred',
      'playbook/the-heavy#possessions': ['smithy'],
    })
  })

  it('leaves the old character unchanged (so undo can go back to it)', () => {
    const original = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    const { character } = setBlockValue(original, 'playbook/the-heavy#hp', 14)
    expect(original.values).toEqual({})
    expect(character.values['playbook/the-heavy#hp']).toBe(14)
  })

  it('records each change with the value before and after', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = setBlockValue(character, 'playbook/the-heavy#xp', 4).character
    const { change } = setBlockValue(character, 'playbook/the-heavy#xp', 5)
    expect(change).toMatchObject({
      recordType: 'character',
      recordId: character.id,
      action: 'set-value',
      path: 'playbook/the-heavy#xp',
      before: 4,
      after: 5,
    })
  })

  it('can take a value back by clearing it (fixing a mistake, INTERFACE.md C0)', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = setBlockValue(character, 'move/battle-joy#taken', true).character
    const { character: cleared, change } = setBlockValue(character, 'move/battle-joy#taken', undefined)
    expect('move/battle-joy#taken' in cleared.values).toBe(false)
    expect(change.before).toBe(true)
    expect(change.after).toBeUndefined()
  })

  it('updates the "last changed" time', () => {
    const original = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    const { character, change } = renameCharacter(original, 'Brannoc the Bold')
    expect(character.name).toBe('Brannoc the Bold')
    expect(character.updatedAt).toBe(change.at)
  })
})

describe('inserts', () => {
  it('attaches an insert once, even if added twice', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = addInsert(character, 'insert/animal-companion').character
    character = addInsert(character, 'insert/animal-companion').character
    expect(character.insertIds).toEqual(['insert/animal-companion'])
  })

  it('keeps an insert\'s values when it is removed, so adding it back restores them', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = addInsert(character, 'insert/animal-companion').character
    character = setBlockValue(character, 'insert/animal-companion#hp', 6).character
    character = removeInsert(character, 'insert/animal-companion').character
    expect(character.insertIds).toEqual([])
    expect(character.values['insert/animal-companion#hp']).toBe(6)
  })
})

describe('inventory', () => {
  it('adds items, equips them and marks uses', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = addInventoryItem(character, 'item/battleaxe').character
    const itemId = character.inventory[0].id
    expect(character.inventory[0]).toMatchObject({ entryId: 'item/battleaxe', equipped: false, usesMarked: 0 })
    character = updateInventoryItem(character, itemId, { equipped: true, usesMarked: 1 }).character
    expect(character.inventory[0]).toMatchObject({ equipped: true, usesMarked: 1 })
  })

  it('can carry the same book item twice, as separate copies', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = addInventoryItem(character, 'item/firkin').character
    character = addInventoryItem(character, 'item/firkin').character
    expect(character.inventory).toHaveLength(2)
    expect(character.inventory[0].id).not.toBe(character.inventory[1].id)
  })

  it('removes one copy and records what was removed', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = addInventoryItem(character, 'item/firkin').character
    const item = character.inventory[0]
    const { character: after, change } = removeInventoryItem(character, item.id)
    expect(after.inventory).toEqual([])
    expect(change.before).toEqual(item)
  })

  it('refuses to change an item the character doesn\'t have', () => {
    const character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    expect(() => updateInventoryItem(character, 'missing', { equipped: true })).toThrow()
  })
})

describe('change log order', () => {
  it('gives quick successive changes strictly increasing times', () => {
    let character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    const times: string[] = []
    for (let hp = 20; hp > 0; hp -= 1) {
      const result = setBlockValue(character, 'playbook/the-heavy#hp', hp)
      character = result.character
      times.push(result.change.at)
    }
    expect([...times].sort()).toEqual(times)
    expect(new Set(times).size).toBe(times.length)
  })
})

describe('last open tab', () => {
  it('remembers the tab', () => {
    const character = createCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    expect(setLastTab(character, 'moves').character.lastTab).toBe('moves')
  })
})

describe('new, duplicated and renamed characters (step 2.2)', () => {
  it('a new character has its name in the playbook name field', () => {
    const character = newCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    expect(character.values['playbook/the-heavy#name']).toBe('Brannoc')
  })

  it('a duplicate copies everything under a new id and name', () => {
    let character = newCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    character = setBlockValue(character, 'playbook/the-heavy#hp', 12).character
    character = addInventoryItem(character, 'item/battleaxe').character
    const copy = duplicateCharacter(character, 'Brannoc (copy)')
    expect(copy.id).not.toBe(character.id)
    expect(copy.name).toBe('Brannoc (copy)')
    expect(copy.values['playbook/the-heavy#hp']).toBe(12)
    expect(copy.values['playbook/the-heavy#name']).toBe('Brannoc (copy)')
    expect(copy.inventory[0].entryId).toBe('item/battleaxe')
    expect(copy.inventory[0].id).not.toBe(character.inventory[0].id)
    // Changing the copy leaves the original alone.
    copy.values['playbook/the-heavy#hp'] = 3
    expect(character.values['playbook/the-heavy#hp']).toBe(12)
  })

  it('writing in the name field renames the character; other fields do not', () => {
    const character = newCharacter(campaignId, 'Brannoc', 'playbook/the-heavy')
    const changes = setValueKeepingName(character, 'playbook/the-heavy#name', 'Brannoc the Bold')
    expect(changes).toHaveLength(2)
    expect(changes[1].character.name).toBe('Brannoc the Bold')
    expect(setValueKeepingName(character, 'playbook/the-heavy#hp', 3)).toHaveLength(1)
    expect(setValueKeepingName(character, 'playbook/the-heavy#name', '')).toHaveLength(1)
  })
})
