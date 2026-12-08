// German capitalisation in names (decided 2026-12-08, the user; OPEN_QUESTIONS 93 b, 98 a).
// The source's German names are written like English titles ("Gefahr Trotzen", "Schwer zu Töten").
// German capitalises the first word and nouns only: every word after the first is lower-cased, except
// the words the German text itself capitalises in the middle of a sentence (nouns, "SL", "HP").
// Which words those are is counted from all of the German text, so no word list is kept by hand;
// the few names where the count is wrong (proper names such as "Die Goldene Eiche") are in `keepAsIs`.
import type { Entry } from '../../src/core/model'
import { plainText } from './inline'

/**
 * Names that keep their capitals: proper names, where German capitalises the adjective too (the places,
 * set by hand on 2026-12-07, OQ 91 a; beings and places with a name of their own), and names the count
 * would get wrong where the source's capitals are already right.
 */
export const keepAsIs = new Set<string>([
  'Die Goldene Eiche',
  'Der Große Wald',
  'Der Verfallene Turm',
  'Das Dorf Stonetop',
  'Der Bleiche Jäger',
  'Die Stillen Zwillinge',
  'Die Weißen Böcke',
  'Stimme des Ewigen Schlunds',
  'Die Gwraig Wen',
  'Hand des Aals Sannan',
  'Zerschmetternde Worte des Aalz Childric',
  // A Green Lord ("Grüne Herren", Book II) is a name.
  'Der Schatten des Grünen Herrn',
  'Wahrheit oder Folgen',
  'Edles Auftreten',
  'Haltet die Herdfeuer am Brennen',
  'Eine Handvoll Kupfermünzen',
  'Ärger ankündigen (zukünftig oder außerhalb des Geschehens)',
  'Nimm das Fantastische und das Alltägliche an',
  'Stell dich ihren Wünschen entgegen',
  'Lass den Dingen Raum',
  'Nenne ihnen die Konsequenzen/ Voraussetzungen (und frag dann)',
])

/** Names set by hand where the count picks the wrong form (source name → German capitalisation). */
export const byHandNames: Record<string, string> = {
  'Der Gefahr Ins Gesicht Lachen': 'Der Gefahr ins Gesicht lachen',
  'Für das Grössere Wohl': 'Für das grössere Wohl',
  'Und Siehe, ein Fahles Pferd': 'Und siehe, ein fahles Pferd',
  'Heliors Unblinzelndes Auge': 'Heliors unblinzelndes Auge',
  'Das Erste Tauwetter des Frühlings': 'Das erste Tauwetter des Frühlings',
  'Wir Glücklichen Wenigen': 'Wir glücklichen Wenigen',
  'Die Sonne Verdunkeln': 'Die Sonne verdunkeln',
  'Triumphal Heimkehren': 'Triumphal heimkehren',
  'Das Gift Herausziehen': 'Das Gift herausziehen',
  'Den Mächtigen die Wahrheit Sagen': 'Den Mächtigen die Wahrheit sagen',
  'Mich Kriegt Keiner Klein': 'Mich kriegt keiner klein',
  'Bad aus Heilendem Licht': 'Bad aus heilendem Licht',
  'Wahrheit Sprechen, Geheimnisse Flüstern': 'Wahrheit sprechen, Geheimnisse flüstern',
  'Die Angekettete Bestie': 'Die angekettete Bestie',
  'Einen Kodex-zauber Wirken': 'Einen Kodex-Zauber wirken',
  'Der Hungernde Schlund des Hlad': 'Der hungernde Schlund des Hlad',
  'Die Wurzeln Reichen Tief': 'Die Wurzeln reichen tief',
  'Laoj Daveths Galvanische Infusion': 'Laoj Daveths galvanische Infusion',
  // The arcanum's own texts quote these names with capitals, so the count takes the adjective for a noun.
  'Die Azurne Hand': 'Die azurne Hand',
  'Das Rote Zepter': 'Das rote Zepter',
  'Die Flüsternden Felsen': 'Die flüsternden Felsen',
  'Die Unaussprechlichen Worte': 'Die unaussprechlichen Worte',
}

type Counts = Map<string, { upper: number; lower: number }>

const wordPattern = /^\p{L}[\p{L}-]*$/u

/**
 * How often each word is written with a capital and in lower case in the middle of a sentence.
 * The names themselves are taken out of the texts first: the source quotes move names in title case.
 */
export function countMidSentence(texts: string[], names: string[]): Counts {
  const counts: Counts = new Map()
  const sorted = [...new Set(names)].filter((n) => n.includes(' ')).sort((a, b) => b.length - a.length)
  for (const raw of texts) {
    let text = plainText(raw)
    for (const name of sorted) if (text.includes(name)) text = text.split(name).join(' | ')
    for (const line of text.split('\n')) {
      // A sentence starts at the line's start, after . ! ? : • ( „ " | and after a number ("1 Gold").
      const tokens = line.split(/\s+/)
      let start = true
      for (const token of tokens) {
        if (!token) continue
        const word = token.replace(/^[(„"'‚»«[]+/, '').replace(/[)“"'‘»«\].,;:!?…]+$/, '')
        const opens = /^[(„"'‚»«[|]/.test(token)
        if (!start && !opens && wordPattern.test(word) && word !== word.toUpperCase()) {
          const key = word.toLowerCase()
          const count = counts.get(key) ?? { upper: 0, lower: 0 }
          if (/^\p{Lu}/u.test(word)) count.upper++
          else count.lower++
          counts.set(key, count)
        }
        start = /[.!?:•|…]["“”)]*$/.test(token) || token === '•' || token === '|' || token === '–' || /^\d/.test(token)
      }
    }
  }
  return counts
}

const endings = ['em', 'en', 'er', 'es', 'e', 'n', 's', 't']
const addedEndings = ['', 'e', 'en', 'er', 'es', 'em', 't', 'te', 'ten', 'end', 'ende']

/**
 * How a word is written mid-sentence: its own count, or, if the text never uses it so, the count of
 * its family ("Gezielte" → "gezielt", "gezielten"; "Weissen" → "weißen": the names print ß as ss).
 */
export function countOf(word: string, counts: Counts): { upper: number; lower: number } | undefined {
  const key = word.toLowerCase()
  const spellings = [...new Set([key, key.replace(/ss/g, 'ß'), key.replace(/ß/g, 'ss')])]
  for (const s of spellings) if (counts.has(s)) return counts.get(s)
  const family = new Set<string>()
  for (const s of spellings) {
    const stems = [s, ...endings.filter((e) => s.endsWith(e) && s.length - e.length >= 4).map((e) => s.slice(0, -e.length))]
    for (const stem of stems) for (const e of addedEndings) family.add(stem + e)
  }
  let upper = 0
  let lower = 0
  for (const f of family) {
    const c = counts.get(f)
    if (c) {
      upper += c.upper
      lower += c.lower
    }
  }
  return upper + lower >= 2 ? { upper, lower } : undefined
}

const articles = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'eines', 'einer'])
const bare = (token: string) => token.replace(/^[^\p{L}]+|[^\p{L}-]+$/gu, '')
const isNoun = (word: string, counts: Counts) => {
  const c = countOf(word, counts)
  return !!c && c.upper > c.lower
}

/** One word after the first, in German capitalisation. */
function wordCase(token: string, previous: string | undefined, next: string | undefined, counts: Counts): string {
  const match = /^([^\p{L}]*)(\p{L}[\p{L}-]*)(.*)$/u.exec(token)
  if (!match) return token
  const [, before, word, after] = match
  if (!/^\p{Lu}/u.test(word)) return token
  // Acronyms and initials ("SL", "HP", "NSC") stay.
  if (word.length > 1 && word === word.toUpperCase()) return token
  const lowered = `${before}${word.charAt(0).toLowerCase()}${word.slice(1)}${after}`
  const count = countOf(word, counts)
  // A word the text never uses in the middle of a sentence keeps its capital (unknown: shown in the list).
  if (!count) return token
  if (count.upper <= count.lower) return lowered
  // "Die Tiefen Wesen": with an adjective's ending, after an article and before a noun, it is an adjective
  // ("die tiefen Wesen"), unless the text nearly always capitalises it ("den Dingen", "die Konsequenzen").
  const adjectiveEnding = /(e|en|er|es|em)$/.test(word)
  const mostlyNoun = count.upper >= 3 && count.lower === 0
  if (adjectiveEnding && !mostlyNoun && previous && articles.has(bare(previous).toLowerCase()) && next && !/[,:/]$/.test(token) && /^\p{Lu}/u.test(bare(next)) && isNoun(bare(next), counts)) return lowered
  return token
}

/** A name in German capitalisation: the first word and nouns capitalised. */
export function germanNameCase(name: string, counts: Counts): string {
  if (keepAsIs.has(name)) return name
  if (Object.hasOwn(byHandNames, name)) return byHandNames[name]
  // An English name kept in brackets ("Norubas Eissphäre (Noruba's Ice Sphere)") stays as printed.
  const bracket = /^(.*?)(\s*\([^)]*\p{Lu}[^)]*\))$/u.exec(name)
  if (bracket && !/[äöüß]/.test(bracket[2]) && /'s\b|\b(the|of)\b|^\s*\((\p{Lu}\p{Ll}+ ?)+\)$/u.test(bracket[2])) return germanNameCase(bracket[1], counts) + bracket[2]
  const tokens = name.split(' ')
  let first = true
  return tokens
    .map((token, i) => {
      if (first) {
        if (/\p{L}/u.test(token)) first = false
        return token
      }
      return wordCase(token, tokens[i - 1], tokens[i + 1], counts)
    })
    .join(' ')
}

export type NameChange = { id: string; kind: string; en: string; before: string; after: string; unknown: string[] }

/**
 * Puts every entry's German name in German capitalisation, and every other text that is exactly an old
 * name (a heading or an option that names a move). Returns the list of changes for checking by eye.
 */
export function applyGermanNameCase(entries: Entry[], allGermanTexts: string[], eachText: (value: unknown, change: (text: { en: string; de?: string }) => void) => void): NameChange[] {
  const names = entries.map((e) => e.name.de).filter((n): n is string => !!n)
  const counts = countMidSentence(allGermanTexts, names)
  const changes: NameChange[] = []
  const renamed = new Map<string, string>()
  for (const entry of entries) {
    const before = entry.name.de
    if (!before) continue
    const after = germanNameCase(before, counts)
    const unknown = before
      .split(' ')
      .slice(1)
      .map((t) => t.replace(/^[^\p{L}]+|[^\p{L}-]+$/gu, ''))
      .filter((w) => /^\p{Lu}\p{Ll}/u.test(w) && !counts.has(w.toLowerCase()))
    if (after !== before) {
      entry.name.de = after
      renamed.set(before, after)
    }
    if (after !== before || unknown.length) changes.push({ id: entry.id, kind: entry.kind, en: entry.name.en, before, after, unknown })
  }
  // Texts that are exactly a renamed name (move options, headings) follow.
  eachText(entries, (text) => {
    if (text.de && renamed.has(text.de)) text.de = renamed.get(text.de)
  })
  return changes
}
