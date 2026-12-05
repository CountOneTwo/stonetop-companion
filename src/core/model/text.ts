// Text shown to the user that exists in several languages.
// English is always there (the human-written original); German may be missing.

export type LanguageCode = 'en' | 'de'

/** A piece of text in English and, if available, German. */
export type LocalizedText = {
  en: string
  de?: string
}

/** Returns the text in the wanted language, falling back to English. */
export function textIn(text: LocalizedText, language: LanguageCode): string {
  return text[language] ?? text.en
}
