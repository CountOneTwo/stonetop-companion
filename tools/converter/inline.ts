// Small helpers for the book's inline text (which uses <b> and <i> only).
import type { LocalizedText } from '../../src/core/model'

/**
 * Tidies inline markup: the extraction splits bold/italic runs at every printed line break
 * ("<b><i>spill blood</i></b> <b><i>and more</i></b>"); those pieces are joined again.
 */
export function cleanInline(html: string): string {
  return html
    .replace(/<\/i><\/b>\s+<b><i>/g, ' ')
    .replace(/<\/b>\s+<b>/g, ' ')
    .replace(/<\/i>\s+<i>/g, ' ')
    // "<b>on a 10</b>+" → "<b>on a 10+</b>"
    .replace(/(\d)<\/b>([+-])/g, '$1$2</b>')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The text without markup. */
export function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/\s+/g, ' ')
    .trim()
}

/** An id-friendly name: "PERSUADE (vs. NPCs)" → "persuade-vs-npcs". */
export function slug(text: string): string {
  return plainText(text)
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** "BATTLE JOY" → "Battle Joy"; small words stay small ("Carved Out of Wood"). */
export function titleCase(text: string): string {
  const small = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'of', 'or', 'the', 'to', 'on', 'in', 'vs.'])
  const words = text.toLowerCase().split(' ')
  return words
    .map((word, index) =>
      index > 0 && index < words.length - 1 && small.has(word.replace(/^\(/, '')) ? word : word.replace(/^(\(?)(\p{L})/u, (_, p: string, l: string) => p + l.toUpperCase()),
    )
    .join(' ')
    .replace(/\bNpcs\b/, 'NPCs')
    .replace(/\bPcs\b/, 'PCs')
}

export function english(text: string): LocalizedText {
  return { en: text }
}

/** Removes a leading separator left over after taking a name off the front (": text" → "text"). */
export function trimLeadingSeparator(html: string): string {
  return html.replace(/^\s*[:,—-]\s*/, '').trim()
}
