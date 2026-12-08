// German for the converted content (step 1.2e, CONTENT.md 4).
// The source project's German files keep the English file's skeleton line for line (same markers,
// same order; checked for all files). So every English line has a German twin, and a text the
// converter built from English lines gets its German from the same lines:
//   1. the whole text is one line (or one tab-separated field of a line);
//   2. it is several lines in a row, joined with spaces (a paragraph broken by a page);
//   3. it is a piece of a line, cut at the bold parts ("<b>SHERIFF</b> You keep order…" → the name,
//      and the text after it), and the bold parts line up in both languages;
//   4. it is a name made from a bold part ("BATTLE JOY" → "Battle Joy", German in the same casing).
// A text that can't be matched keeps English only; the app shows English then (textIn falls back).
// The German is machine-made (by the source project); the app can show the English original.
// What the source has no German for is translated by hand (by Claude, 2026-12-06, asked by the user):
// germanByHand.json, English → German, used before the source's lines. A few source pairs that are
// shifted by one are corrected in `corrected`.
import type { Entry, LocalizedText } from '../../src/core/model'
import germanByHand from './germanByHand.json'
import { cleanInline, plainText, titleCase } from './inline'
import { parseSource } from './markers'

/** Words the converter writes itself (not from the book's lines), with their German. */
const ownWords: Record<string, string> = {
  ___: '___',
  Pronouns: 'Pronomen',
  he: 'er',
  she: 'sie',
  they: 'they',
  // The source's German keeps "HP" ("HP (max. 20)").
  HP: 'HP',
  Moves: 'Spielzüge',
  'Your agenda': 'Deine Agenda',
}

/**
 * Corrections of the source's German. Pairs that are wrong: in the Would-be Hero's "destined" lists the German is shifted by one
 * ("water" → "die Fae", "the Fae" → "die Götter", "war" → "Krieg Wasser").
 */
const corrected: Record<string, string> = {
  anointed: 'gesalbt',
  'marked at birth': 'bei der Geburt gezeichnet',
  war: 'Krieg',
  water: 'Wasser',
  'the Fae': 'die Fae',
  'the gods': 'die Götter',
  'the Makers': 'die Erbauer',
  // The Blessed's offerings: the source glued two options' German together.
  'pure rain water': 'reines Regenwasser',
  'metal nails/tools': 'Nägel/Werkzeug aus Metall',
  // The debilities: the source keeps them in English; in German since the user asked (2026-12-06).
  weakened: 'geschwächt',
  dazed: 'benommen',
  miserable: 'elend',
  // Names that read wrong in the finder (2026-12-06): a shifted line, all capitals, a case ending.
  Defend: 'Verteidigen',
  'Advantage/disadvantage': 'Vorteil/Nachteil',
  'Persuade (vs. NPCs)': 'Überzeugen (gegenüber NSC)',
  'Persuade (vs. PCs)': 'Überzeugen (gegenüber SC)',
  Supplies: 'Vorräte',
  // Move names that took the verb form of the sentence they were read from (content audit 2026-12-08).
  'Seek Insight': 'Erkenntnis suchen',
  Requisition: 'Anfordern',
  'Have What You Need': 'Das Nötige dabeihaben',
  'Keep Company': 'Gesellschaft leisten',
  'Make Camp': 'Ein Lager aufschlagen',
  Forage: 'Nahrung suchen',
  'Make a Plan': 'Einen Plan schmieden',
}

const byHand: Record<string, string> = germanByHand

/** German small words that stay lower case inside a name made from capitals. */
const smallGermanWords = new Set(['und', 'oder', 'der', 'die', 'das', 'des', 'dem', 'den', 'von', 'vom', 'mit', 'zu', 'zum', 'zur', 'im', 'in', 'am', 'an', 'auf', 'für', 'aus', 'ein', 'eine', 'einer', 'eines', 'einem', 'einen', 'ohne', 'gegen', 'über', 'unter', 'wie', 'als', 'bei', 'nach', 'vor', 'vs.'])

/**
 * "BLUTGETRÄNKTE VERGANGENHEIT" → "Blutgetränkte Vergangenheit". German capitalizes nouns only, which
 * can't be told from capitals; every word but the small ones is capitalized, like an English title.
 */
export function germanTitle(text: string): string {
  if (text !== text.toUpperCase()) return text
  return text
    .toLowerCase()
    .split(' ')
    .map((word, index) => (index > 0 && smallGermanWords.has(word) ? word : word.replace(/^(\(?)(\p{L})/u, (_, p: string, l: string) => p + l.toUpperCase())))
    .join(' ')
}

const bold = /<b>(.*?)<\/b>/g

export class Translator {
  private readonly exact = new Map<string, string>()
  private readonly byPlain = new Map<string, string>()
  private readonly lines: { en: string; de: string }[] = []
  private readonly startsWith = new Map<string, number[]>()
  private readonly startsWithShort = new Map<string, number[]>()
  private readonly prefixIndex = new Map<string, { en: string; de: string }[]>()
  /** Titles from the files' headers ("# title: Der Haudegen"), by English title. */
  readonly titles = new Map<string, string>()
  total = 0
  translated = 0
  readonly missed: string[] = []

  /** Adds one English file and its German twin. Returns false if their skeletons differ. */
  addFile(englishText: string, germanText: string): boolean {
    const en = parseSource(englishText)
    const de = parseSource(germanText)
    const title = /^# title: (.+)$/m.exec(germanText)?.[1]?.trim()
    if (title) {
      this.titles.set(en.title, title)
      this.learn(en.title, title)
    }
    if (en.markers.length !== de.markers.length || en.markers.some((m, i) => m.tag !== de.markers[i].tag)) return false
    en.markers.forEach((m, i) => {
      if (m.tag === 'STATS') {
        try {
          this.learnJson(JSON.parse(m.args[0] ?? ''), JSON.parse(de.markers[i].args[0] ?? ''))
        } catch {
          // not JSON: nothing to learn
        }
        return
      }
      m.args.forEach((arg, a) => {
        const englishLine = cleanInline(arg)
        const germanLine = cleanInline(de.markers[i].args[a] ?? '')
        if (!englishLine || !germanLine) return
        this.learn(englishLine, germanLine)
        // Sentence by sentence, when both lines have as many ("…the GM picks 1:", "Don't mark XP. If you want…").
        const sentences = (s: string) => s.split(/(?<=[.;:!?])\s+(?=[<\p{Lu}(•…])/u).map(trimPiece).filter(Boolean)
        const englishSentences = sentences(englishLine)
        const germanSentences = sentences(germanLine)
        if (englishSentences.length > 1 && englishSentences.length === germanSentences.length) {
          englishSentences.forEach((s, n) => this.learn(s, germanSentences[n]))
          // And every run of sentences from the second on ("If you want… then try again.").
          for (let n = 1; n < englishSentences.length - 1; n++) this.learn(englishSentences.slice(n).join(' '), germanSentences.slice(n).join(' '))
        }
        // "Background (pick 1)" → "Background"; "Hideouts (◇◇◇ uses)" is kept whole too.
        const englishHead = /^(.+?)\s*\([^)]*\)\s*:?$/.exec(englishLine)
        const germanHead = /^(.+?)\s*\([^)]*\)\s*:?$/.exec(germanLine)
        if (englishHead && germanHead) this.learn(englishHead[1], germanHead[1])
        // A name in front of the text even when the bold parts don't line up ("<b>STENTORIAN</b> ◇◇ When you…").
        if (/^<b>/.test(englishLine) && /^<b>/.test(germanLine)) {
          this.learn(trimPiece(englishLine.replace(/^<b>.*?<\/b>/, '')), trimPiece(germanLine.replace(/^<b>.*?<\/b>/, '')))
          const englishName = /^<b>(.*?)<\/b>/.exec(englishLine)![1]
          const germanName = /^<b>(.*?)<\/b>/.exec(germanLine)![1]
          this.learn(englishName, germanName)
          this.learn(titleCase(plainText(englishName)), germanTitle(plainText(germanName)))
        }
        if (a === 0) {
          this.startsWith.set(englishLine.slice(0, 24), [...(this.startsWith.get(englishLine.slice(0, 24)) ?? []), this.lines.length])
          this.startsWithShort.set(englishLine.slice(0, 12), [...(this.startsWithShort.get(englishLine.slice(0, 12)) ?? []), this.lines.length])
          this.lines.push({ en: englishLine, de: germanLine })
        }
        // The pieces between and inside the bold parts, when both languages have as many.
        const englishBold = [...englishLine.matchAll(bold)].map((b) => b[1])
        const germanBold = [...germanLine.matchAll(bold)].map((b) => b[1])
        if (englishBold.length && englishBold.length === germanBold.length) {
          englishBold.forEach((b, n) => {
            this.learn(b, germanBold[n])
            this.learn(titleCase(plainText(b)), germanTitle(plainText(germanBold[n])))
          })
          const englishParts = englishLine.split(/<b>.*?<\/b>/)
          const germanParts = germanLine.split(/<b>.*?<\/b>/)
          englishParts.forEach((p, n) => this.learn(trimPiece(p), trimPiece(germanParts[n] ?? '')))
          // "<b>NAME</b> the text after it" → the text after it.
          this.learn(trimPiece(englishLine.replace(/^.*?<\/b>/, '')), trimPiece(germanLine.replace(/^.*?<\/b>/, '')))
        }
      })
    })
    return true
  }

  private learn(english: string, german: string): void {
    if (!english || !german || english.length < 2) return
    if (!this.exact.has(english)) {
      this.exact.set(english, german)
      const key = english.slice(0, 12)
      this.prefixIndex.set(key, [...(this.prefixIndex.get(key) ?? []), { en: english, de: german }])
    }
    const key = plainText(english)
    if (key && !this.byPlain.has(key)) this.byPlain.set(key, german)
    // Without the full stop, as results are often stored.
    if (/\.$/.test(key) && /\.$/.test(plainText(german))) {
      const short = key.replace(/\.$/, '')
      if (!this.byPlain.has(short)) this.byPlain.set(short, german.replace(/\.(<\/[bi]>)*$/, '$1'))
    }
    // What the converter cuts off the front of a move's text: its boxes ("◇◇ When you…") and its
    // requirement ("(Requires level 6+) When you…"), which is learned on its own too.
    const boxes = /^[◇○□\s]+/
    if (boxes.test(english) && boxes.test(german)) this.learn(english.replace(boxes, ''), german.replace(boxes, ''))
    const requirement = /^(\([^)]*\))\s*(.+)$/
    const en = requirement.exec(english)
    const de = requirement.exec(german)
    if (en && de) {
      this.learn(en[1], de[1])
      this.learn(en[2], de[2])
    }
  }

  /** The values of a STATS line (JSON) in both languages, side by side. */
  private learnJson(english: unknown, german: unknown): void {
    if (typeof english === 'string' && typeof german === 'string') this.learn(english, german)
    else if (Array.isArray(english) && Array.isArray(german)) english.forEach((e, i) => this.learnJson(e, german[i]))
    else if (english && german && typeof english === 'object' && typeof german === 'object') {
      for (const [k, v] of Object.entries(english)) this.learnJson(v, (german as Record<string, unknown>)[k])
    }
  }

  /** The German for an English text, or undefined. */
  german(english: string): string | undefined {
    if (english in ownWords) return ownWords[english]
    if (Object.hasOwn(corrected, english)) return corrected[english]
    if (Object.hasOwn(byHand, english)) return byHand[english]
    // Several lines ("…pick 1:\n• Avoid…\n• Strike hard…"): each line on its own.
    if (english.includes('\n')) {
      const lines = english.split('\n').map((line) => {
        const bullet = /^(•\s*)(.*)$/.exec(line)
        const german = this.german(bullet ? bullet[2] : line)
        return german === undefined ? undefined : bullet ? `${bullet[1]}${german}` : german
      })
      return lines.every((l) => l !== undefined) ? lines.join('\n') : undefined
    }
    const cleaned = cleanInline(english)
    const found = this.exact.get(cleaned) ?? this.byPlain.get(plainText(cleaned)) ?? this.joined(cleaned) ?? this.prefix(cleaned)
    if (found) return found
    // "Also pick 2:" the converter ended with a colon (a 10+ that picks from the list too): its line without it.
    if (/[^:]:$/.test(cleaned)) {
      const german = this.german(cleaned.slice(0, -1))
      if (german !== undefined) return `${german.replace(/[:.]$/, '')}:`
    }
    // A piece the converter started with a capital ("On a 10+, your maneuver…" → "Your maneuver…").
    const lowered = cleaned.replace(/^(\p{Lu})(?=\p{Ll})/u, (c) => c.toLowerCase())
    if (lowered !== cleaned) {
      const german = this.exact.get(lowered) ?? this.byPlain.get(plainText(lowered))
      if (german) return german.replace(/^(<[^>]+>)*(\p{Ll})/u, (all) => all.toUpperCase().replace(/<\/?[A-Z]+>/g, (tag) => tag.toLowerCase()))
    }
    // "<b>Damage</b> claws d6 (hand)": a label the converter put back in front of a piece of a line.
    const label = /^<b>([^<]+)<\/b>\s+(.+)$/.exec(cleaned)
    if (label) {
      const rest = this.exact.get(label[2]) ?? this.byPlain.get(plainText(label[2]))
      const name = this.exact.get(label[1]) ?? this.byPlain.get(label[1])
      if (rest && name) return `<b>${name}</b> ${rest}`
    }
    return undefined
  }

  /**
   * The start of a line, up to the end of a bold part ("When you <b><i>take up a defensive stance</i></b>"
   * from "…stance</i></b>, roll +CON"): the German line up to the same bold part.
   */
  private prefix(text: string): string | undefined {
    const closes = text.match(/<\/b>/g)?.length ?? 0
    if (!closes || !/<\/b>\W*$/.test(text)) return undefined
    for (const line of this.prefixIndex.get(text.slice(0, 12)) ?? []) {
      if (!line.en.startsWith(text) || line.en === text) continue
      // The same number of bold parts up to there in German, or the cut would land elsewhere.
      if ((line.en.match(/<\/b>/g)?.length ?? 0) !== (line.de.match(/<\/b>/g)?.length ?? 0)) continue
      let at = -1
      for (let n = 0; n < closes; n++) {
        at = line.de.indexOf('</b>', at + 1)
        if (at < 0) return undefined
      }
      return line.de.slice(0, at + 4).replace(/<\/i>$/, '') + (line.de.slice(at + 4).startsWith('</i>') ? '</i>' : '')
    }
    return undefined
  }

  /** Several lines in a row, joined with spaces. */
  private joined(text: string): string | undefined {
    for (const start of this.startsWith.get(text.slice(0, 24)) ?? []) {
      let rest = text
      const german: string[] = []
      for (let i = start; i < this.lines.length && rest; i++) {
        const line = this.lines[i]
        if (!rest.startsWith(line.en)) break
        german.push(line.de)
        rest = rest.slice(line.en.length).replace(/^ /, '')
      }
      if (!rest && german.length > 1) return german.join(' ')
    }
    return undefined
  }

  /** Fills in German on every text of the entries (in place). */
  translate(entries: Entry[]): void {
    const visit = (value: unknown): void => {
      if (Array.isArray(value)) return value.forEach(visit)
      if (!value || typeof value !== 'object') return
      const object = value as Record<string, unknown>
      if (typeof object.en === 'string' && Object.keys(object).every((k) => k === 'en' || k === 'de')) {
        const text = object as LocalizedText
        if (!text.en.trim()) return
        this.total++
        const de = text.de ?? this.german(text.en)
        if (de) {
          text.de = de
          this.translated++
        } else if (this.missed.length < 2000) this.missed.push(text.en)
        return
      }
      Object.values(object).forEach(visit)
    }
    visit(entries)
  }
}

/** A piece between bold parts, without the separators around it. */
function trimPiece(text: string): string {
  return text.replace(/^\s*[:,;—–-]?\s*/, '').replace(/[\s;,]+$/, '').trim()
}
