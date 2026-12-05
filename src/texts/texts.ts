// Interface texts (buttons, headings, messages) in English and German.
// Rule G5: no interface or game text in code; texts live in en.json / de.json.
// The language switch itself comes in build step 2.4; until then the browser's language decides.
import en from './en.json'
import de from './de.json'

export type Language = 'en' | 'de'

const textsByLanguage: Record<Language, Record<string, string>> = { en, de }

/** Picks German if the browser prefers it, otherwise English. */
function detectLanguage(): Language {
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en'
}

const currentLanguage: Language = detectLanguage()

/** Returns the text for a key in the current language (falls back to English, then to the key itself). */
export function t(key: string): string {
  return textsByLanguage[currentLanguage][key] ?? textsByLanguage.en[key] ?? key
}
