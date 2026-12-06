// The app's language (CONTENT.md 4: one setting for the whole app) and the "show English original" switch.
// Kept on this device (browser storage). Everything that reads it updates when it changes.
import type { LanguageCode } from '../core/model'

const storageKey = 'stonetop-companion/language'

/** The language saved on this device, or else the browser's language. */
function startLanguage(): LanguageCode {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(storageKey) : null
  if (saved === 'en' || saved === 'de') return saved
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en'
}

/** The current language, and whether book texts are shown in their English original instead. */
export const languageState = $state<{ code: LanguageCode; showOriginal: boolean }>({ code: startLanguage(), showOriginal: false })

/** Switches the language and remembers it on this device. */
export function setLanguage(code: LanguageCode): void {
  languageState.code = code
  languageState.showOriginal = false
  localStorage.setItem(storageKey, code)
  document.documentElement.lang = code
}

/** The language book texts are shown in right now. */
export function bookLanguage(): LanguageCode {
  return languageState.showOriginal ? 'en' : languageState.code
}
