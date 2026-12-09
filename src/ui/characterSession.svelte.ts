// The character that is open on screen: keeps it in memory for the screen, and saves every change
// on the device straight away, in order (CHARACTER_SHEET.md 2: saved automatically).
import type { CharacterChange } from '../core/characters'
import { setValueKeepingName, unloggedActions } from '../core/characters'
import type { BlockValue, Character } from '../core/model'
import { getEntry } from '../content/library'
import { applyCharacterChange, loadCharacter } from '../storage/characterStore'
import type { SheetContext } from './blocks/sheetContext'
import { database } from './database'
import { saving } from './saveStatus.svelte'
import { onOtherTabChange, reloadWhenIdle } from './otherTabs'

export class CharacterSession implements SheetContext {
  character: Character = $state.raw()!
  /** Set when saving failed, so the screen can say so. */
  saveError: string | undefined = $state()
  readonly readonly = false
  private saving: Promise<void> = Promise.resolve()
  /** Saves not finished yet. */
  private pending = 0
  /** Whether changes are still being saved. */
  get busy(): boolean {
    return this.pending > 0
  }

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
    // Another player's sheet from the GM's file is shown, never changed here (Phase 11.3); only the open tab is remembered.
    const all = Array.isArray(changes) ? changes : [changes]
    const list = this.character.viewOnly ? all.filter((c) => unloggedActions.has(c.change.action)) : all
    if (!list.length) return
    this.character = list[list.length - 1].character
    for (const change of list) {
      this.pending++
      this.saving = this.saving
        .then(() => saving('character', () => applyCharacterChange(database, change), ['character', change.character.id]))
        .then(() => {
          // Saving works again: the message goes away.
          if (this.saveError) this.saveError = undefined
        })
        .catch((error: unknown) => {
          this.saveError = String(error)
        })
        .finally(() => this.pending--)
    }
  }

  /** Lets this device change another player's sheet after all (it then counts as this device's own copy). */
  async makeEditable(): Promise<void> {
    const { viewOnly: _viewOnly, ...rest } = this.character
    this.character = rest
    await saving('character', () => database.characters.put($state.snapshot(rest) as Character), ['character', rest.id])
  }

  /**
   * Follows changes made to this character in another open copy of the app (review 2026-12-09,
   * finding 4): reads it again once nothing here is waiting to be saved. Call what it returns to stop.
   */
  followOtherTabs(): () => void {
    return onOtherTabChange((kind, id) => {
      if (kind !== 'everything' && (kind !== 'character' || id !== this.character.id)) return
      reloadWhenIdle(() => this.pending > 0, () => {
        loadCharacter(database, this.character.id).then((fresh) => {
          if (fresh && this.pending === 0) this.character = fresh
        }).catch(() => {})
      })
    })
  }
}
