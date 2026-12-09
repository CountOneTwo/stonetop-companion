// The character that is open on screen: keeps it in memory for the screen, and saves every change
// on the device straight away, in order (CHARACTER_SHEET.md 2: saved automatically).
import type { CharacterChange } from '../core/characters'
import { setValueKeepingName } from '../core/characters'
import type { BlockValue, Character } from '../core/model'
import { getEntry } from '../content/library'
import { applyCharacterChange } from '../storage/characterStore'
import type { SheetContext } from './blocks/sheetContext'
import { database } from './database'
import { saving } from './saveStatus.svelte'

export class CharacterSession implements SheetContext {
  character: Character = $state.raw()!
  /** Set when saving failed, so the screen can say so. */
  saveError: string | undefined = $state()
  readonly readonly = false
  private saving: Promise<void> = Promise.resolve()

  constructor(character: Character) {
    this.character = character
  }

  get values(): Record<string, BlockValue> {
    return this.character.values
  }

  entry = getEntry

  /** Changes one value (the name field also renames the character) and saves it. */
  set = (reference: string, value: BlockValue | undefined): void => {
    // A value from a screen's reactive state (a list of tags) is stored as plain data.
    this.apply(setValueKeepingName(this.character, reference, value === undefined ? undefined : ($state.snapshot(value) as BlockValue)))
  }

  /** Takes the results of rules from core/characters.ts: shows the new character and saves each change in order. */
  apply(changes: CharacterChange | CharacterChange[]): void {
    const list = Array.isArray(changes) ? changes : [changes]
    if (!list.length) return
    this.character = list[list.length - 1].character
    for (const change of list) {
      this.saving = this.saving
        .then(() => saving('character', () => applyCharacterChange(database, change)))
        .then(() => {
          // Saving works again: the message goes away.
          if (this.saveError) this.saveError = undefined
        })
        .catch((error: unknown) => {
          this.saveError = String(error)
        })
    }
  }
}
