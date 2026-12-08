// Font mode: a TRIAL on the font-options branch (2026-12-08, docs/FONT_OPTIONS.md), not decided.
// Picked in Settings, remembered on this device only, like the theme. The fonts are in theme/fonts.css.
import { loadPref, savePref } from './devicePrefs'

export type FontChoice = 'system' | 'alegreya' | 'vollkorn' | 'mixed' | 'readable'
export const fontChoices: FontChoice[] = ['system', 'alegreya', 'vollkorn', 'mixed', 'readable']

const key = 'font'

function apply(choice: FontChoice): void {
  if (choice === 'system') delete document.documentElement.dataset.font
  else document.documentElement.dataset.font = choice
}

class FontMode {
  choice: FontChoice = $state(loadPref<FontChoice>(key, 'system'))

  /** Puts the remembered choice on the page (at start, before anything is drawn). */
  start(): void {
    apply(fontChoices.includes(this.choice) ? this.choice : 'system')
  }

  set(choice: FontChoice): void {
    this.choice = choice
    savePref(key, choice)
    apply(choice)
  }
}

export const fontMode = new FontMode()
