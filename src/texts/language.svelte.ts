// The app's language (CONTENT.md 4: one setting for the whole app, interface and game text).
// Switched with the one language button in the top bar (decided 2026-12-06); kept on this device
// (browser storage). Everything that reads it updates when it changes.
import type { LanguageCode } from '../core/model'

const storageKey = 'stonetop-companion/language'

/** The languages, in the order the button goes through them. */
export const languages: { code: LanguageCode; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'de', short: 'DE', name: 'Deutsch' },
]

/** The language saved on this device, or else the browser's language. */
function startLanguage(): LanguageCode {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(storageKey) : null
  if (saved === 'en' || saved === 'de') return saved
  return typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en'
}

/** The current language. */
export const languageState = $state<{ code: LanguageCode }>({ code: startLanguage() })

/** Switches the language and remembers it on this device. */
export function setLanguage(code: LanguageCode): void {
  languageState.code = code
  localStorage.setItem(storageKey, code)
  document.documentElement.lang = code
}

/** The next language (the button switches between them; with two, it toggles). */
export function nextLanguage(): LanguageCode {
  const at = languages.findIndex((l) => l.code === languageState.code)
  return languages[(at + 1) % languages.length].code
}

/** The language book texts are shown in: the app's language. */
export function bookLanguage(): LanguageCode {
  return languageState.code
}
