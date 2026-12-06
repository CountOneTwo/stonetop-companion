// Checks character files: export, import, copies and the backup reminder (src/core/characterFile.ts).
import { describe, expect, it } from 'vitest'
import { addInventoryItem, newCharacter, setBlockValue } from '../../src/core/characters'
import {
  backupDue,
  CharacterFileError,
  exportFileName,
  makeCharacterFile,
  prepareImport,
  readCharacterFile,
} from '../../src/core/characterFile'
import { createNote } from '../../src/core/notes'

function exampleCharacter() {
  let character = newCharacter('campaign-pc', 'Brannoc', 'playbook/the-heavy')
  character = setBlockValue(character, 'playbook/the-heavy#hp', 12).character
  character = addInventoryItem(character, 'item/battleaxe').character
  return character
}

describe('character files', () => {
  it('a character comes back from its file unchanged (build step 2.3 check)', () => {
    const character = exampleCharacter()
    const { characters } = readCharacterFile(makeCharacterFile([character]))
    expect(characters).toEqual([character])
  })

  it("carries the character's own notes, never GM notes", () => {
    const character = exampleCharacter()
    const own = createNote('campaign-pc', { type: 'character', characterId: character.id }, 'Session 1', '2026-12-01')
    const gm = createNote('campaign-pc', { type: 'gm' }, 'Secret', '2026-12-01')
    const { notes } = readCharacterFile(makeCharacterFile([character], [own, gm]))
    expect(notes.map((n) => n.id)).toEqual([own.id])
  })

  it('refuses other files with a reason', () => {
    const reason = (text: string) => {
      try {
        readCharacterFile(text)
      } catch (error) {
        return (error as CharacterFileError).reason
      }
    }
    expect(reason('not json')).toBe('not-json')
    expect(reason('{"hello": 1}')).toBe('not-a-character-file')
    expect(reason('{"format": "stonetop-companion/characters", "version": 99, "characters": []}')).toBe('newer-version')
    expect(reason('{"format": "stonetop-companion/characters", "version": 1, "characters": [{"id": 3}]}')).toBe('damaged')
  })

  it('an import joins the chosen campaign; as a copy it gets new ids', () => {
    const character = exampleCharacter()
    const note = createNote('campaign-pc', { type: 'character', characterId: character.id }, 'Session 1', '2026-12-01')
    const same = prepareImport(character, [note], 'campaign-phone', false)
    expect(same.character.id).toBe(character.id)
    expect(same.character.campaignId).toBe('campaign-phone')
    expect(same.notes[0].campaignId).toBe('campaign-phone')

    const copy = prepareImport(character, [note], 'campaign-phone', true)
    expect(copy.character.id).not.toBe(character.id)
    expect(copy.character.values).toEqual(character.values)
    expect(copy.character.inventory[0].id).not.toBe(character.inventory[0].id)
    expect(copy.notes[0].id).not.toBe(note.id)
    expect(copy.notes[0].owner).toEqual({ type: 'character', characterId: copy.character.id })
  })

  it('names the file after the character', () => {
    expect(exportFileName('Brannoc the Bold')).toBe('brannoc-the-bold.stonetop.json')
    expect(exportFileName('Ægir Öst')).toBe('gir-ost.stonetop.json')
    expect(exportFileName('???')).toBe('characters.stonetop.json')
  })
})

describe('backup reminder', () => {
  const day = 24 * 60 * 60 * 1000
  const now = new Date('2026-12-20T12:00:00.000Z')
  const daysAgo = (days: number) => new Date(now.getTime() - days * day).toISOString()

  it('reminds after 14 days with changes since the last backup', () => {
    expect(backupDue({ lastBackupAt: daysAgo(15), lastChangeAt: daysAgo(1) }, now)).toBe(true)
    expect(backupDue({ lastBackupAt: daysAgo(10), lastChangeAt: daysAgo(1) }, now)).toBe(false)
  })

  it('stays quiet when nothing changed since the backup, or nothing exists', () => {
    expect(backupDue({ lastBackupAt: daysAgo(30), lastChangeAt: daysAgo(31) }, now)).toBe(false)
    expect(backupDue({}, now)).toBe(false)
  })

  it('without any backup, counts from the first change; "later" snoozes it', () => {
    expect(backupDue({ firstChangeAt: daysAgo(20), lastChangeAt: daysAgo(1) }, now)).toBe(true)
    expect(backupDue({ firstChangeAt: daysAgo(3), lastChangeAt: daysAgo(1) }, now)).toBe(false)
    expect(backupDue({ firstChangeAt: daysAgo(20), lastChangeAt: daysAgo(1), snoozedUntil: daysAgo(-2) }, now)).toBe(false)
  })
})
