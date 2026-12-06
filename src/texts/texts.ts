// Interface texts (buttons, headings, messages) in English and German.
// Rule G5: no interface or game text in code; texts live in en.json / de.json.
// The language comes from language.svelte.ts (switch in the settings, step 2.4).
import en from './en.json'
import de from './de.json'
import { languageState } from './language.svelte'

export type Language = 'en' | 'de'

const textsByLanguage: Record<Language, Record<string, string>> = { en, de }

/**
 * Returns the text for a key in the current language (falls back to English, then to the key itself).
 * "{name}" placeholders are filled from `fill`.
 */
export function t(key: string, fill?: Record<string, string | number>): string {
  const text = textsByLanguage[languageState.code][key] ?? textsByLanguage.en[key] ?? key
  return fill ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in fill ? String(fill[name]) : whole)) : text
}
