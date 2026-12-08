// Font mode (decided 2026-12-08, the user; INTERFACE.md "Fonts"): Book (the default), System, Readable.
// Picked in Settings → Appearance, remembered on this device only, like the theme. The fonts are in theme/fonts.css.
import { loadPref, savePref } from './devicePrefs'

export type FontChoice = 'book' | 'system' | 'readable'
export const fontChoices: FontChoice[] = ['book', 'system', 'readable']

const key = 'font'

/** A saved choice from the trial (alegreya, vollkorn, mixed) or anything unknown becomes Book. */
export function knownFontChoice(saved: unknown): FontChoice {
  return fontChoices.includes(saved as FontChoice) ? (saved as FontChoice) : 'book'
}

function apply(choice: FontChoice): void {
  if (choice === 'system') delete document.documentElement.dataset.font
  else document.documentElement.dataset.font = choice
}

class FontMode {
  choice: FontChoice = $state(knownFontChoice(loadPref<string>(key, 'book')))

  /** Puts the remembered choice on the page (at start, before anything is drawn). */
  start(): void {
    apply(this.choice)
  }

  set(choice: FontChoice): void {
    this.choice = choice
    savePref(key, choice)
    apply(choice)
  }
}

export const fontMode = new FontMode()
