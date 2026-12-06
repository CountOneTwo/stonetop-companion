// Light or dark (decided 2026-12-06, the user): Auto follows the device, or Light / Dark as picked
// in Settings. Remembered on this device only. The colours themselves are in theme/theme.css.
import { loadPref, savePref } from './devicePrefs'

export type ThemeChoice = 'auto' | 'light' | 'dark'
export const themeChoices: ThemeChoice[] = ['auto', 'light', 'dark']

const key = 'theme'

function apply(choice: ThemeChoice): void {
  if (choice === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = choice
}

class Theme {
  choice: ThemeChoice = $state(loadPref<ThemeChoice>(key, 'auto'))

  /** Puts the remembered choice on the page (at start, before anything is drawn). */
  start(): void {
    apply(themeChoices.includes(this.choice) ? this.choice : 'auto')
  }

  set(choice: ThemeChoice): void {
    this.choice = choice
    savePref(key, choice)
    apply(choice)
  }
}

export const theme = new Theme()
