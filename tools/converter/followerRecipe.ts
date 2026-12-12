// The Followers insert as the book's recipe for a follower (2026-12-12, the user: "quite barebones so
// far, no real choice of tags … more comprehensive, without the player play instructions"). Book I,
// "Creating followers" (pp. 476–479): tags from the useful / problematic / mixed blessing examples,
// HP, armor and damage from the book's questions, an instinct and a cost from its examples or written
// in, up to 3 moves, gear. The labels carry the numbers ("Able-bodied: 6 HP"), which is what
// src/core/followers.ts adds up. Read from the chapter in both languages, paired by order.
import type { Block, ChoiceBlock, ChoiceOption, LocalizedText } from '../../src/core/model'
import { slug } from './inline'
import { knownTags } from '../../src/core/customItems'

type Language = 'en' | 'de'
const words = {
  en: { tags: 'H2\tTag examples', instinct: 'H2\t6\tInstinct', cost: 'H2\t8\tCost', groups: ['Useful', 'Problematic', 'Mixed'] },
  de: { tags: 'H2\tBeispiele für Eigenschaften', instinct: 'H2\t6\tInstinkt', cost: 'H2\t8\tPreis', groups: ['Nützliche', 'Problematische', 'Zwiespältige'] },
}
const rangeTags = knownTags.filter((tag) => tag.range)
const plain = (html: string) => html.replace(/<[^>]+>/g, '').trim()

/** The lines after a heading, up to the next heading. */
function under(lines: string[], heading: string): string[] {
  const from = lines.findIndex((l) => l.startsWith(heading))
  if (from < 0) throw new Error(`followerRecipe: no "${heading}"`)
  const to = lines.findIndex((l, i) => i > from && l.startsWith('H2\t'))
  return lines.slice(from + 1, to < 0 ? undefined : to).filter((l) => !l.startsWith('PAGE\t'))
}

/** The three tag lists ("Useful tags: agile, archer, …"), each a list of words. */
function tagLists(lines: string[], lang: Language): string[][] {
  const text = under(lines, words[lang].tags).filter((l) => l.startsWith('P\t')).map((l) => l.slice(2)).join(' ')
  return words[lang].groups.map((group, n) => {
    const start = text.indexOf(`<b>${group}`)
    const next = n + 1 < words[lang].groups.length ? text.indexOf(`<b>${words[lang].groups[n + 1]}`) : text.length
    return [...text.slice(start, next).matchAll(/<i>([^<]+)<\/i>/g)].map((m) => m[1].trim())
  })
}

/** The five tables: [question, unit, rows of label and amount]. */
function tables(lines: string[]): { question: string; unit: string; rows: [string, string][] }[] {
  const found: { question: string; unit: string; rows: [string, string][] }[] = []
  for (const line of lines) {
    const [tag, first, second] = line.split('\t')
    if (tag === 'VT') found.push({ question: first, unit: second, rows: [] })
    else if (tag === 'VR' && found.length) found.at(-1)!.rows.push([first, second])
  }
  return found
}

/** The examples listed as bullets under a heading (instincts, costs). */
const bullets = (lines: string[], heading: string) => under(lines, heading).filter((l) => l.startsWith('B\t')).map((l) => l.slice(2).trim())

const pair = (en: string, de: string | undefined): LocalizedText => (de ? { en, de } : { en })
const blankOption = (en: string, de: string): ChoiceOption => ({ id: 'other', label: { en, de }, blank: true })

/** A choice of the book's examples, with a line to write one's own. */
function exampleChoice(id: string, label: LocalizedText, en: string[], de: string[], pick: number, blank?: ChoiceOption): ChoiceBlock {
  if (en.length !== de.length) throw new Error(`followerRecipe: ${id} has ${en.length} English and ${de.length} German examples`)
  const options: ChoiceOption[] = en.map((word, i) => {
    const writeIn = word.includes('___')
    return { id: slug(word.replace('___', 'blank')) || `option-${i + 1}`, label: pair(word, de[i]), ...(writeIn ? { blank: true } : {}) }
  })
  return { id, type: 'choice', label, pick, minimumPick: 0, options: blank ? [...options, blank] : options }
}

/**
 * The fields of one follower on the Followers insert. The ids the sheet had before stay (name, hp,
 * max-hp, armor, damage, moves, loyalty, gear, notes, exceptional, group): what was written there is
 * kept. Max. HP and Armor, when written, stand instead of what the questions give; Damage says the
 * weapon and its tags ("bow (near)").
 */
export function followerFields(enText: string, deText: string): Block[] {
  const en = enText.split(/\r?\n/)
  const de = deText.split(/\r?\n/)
  const [enTags, deTags] = [tagLists(en, 'en'), tagLists(de, 'de')]
  const [enTables, deTables] = [tables(en), tables(de)]
  if (enTables.length !== 5 || deTables.length !== 5) throw new Error('followerRecipe: expected the 5 tables for HP, armor and damage')
  const unitDe: Record<string, string> = { hp: 'HP', armor: 'Rüstung', damage: '' }
  const table = (n: number, id: string, pick: number): ChoiceBlock => {
    const e = enTables[n]
    const d = deTables[n]
    // "Weak/frail/soft" as printed; the question without its "(pick 1)": the count is shown beside it.
    const question = (text: string) => plain(text).replace(/\s*\([^)]*\)\s*$/, '')
    const amount = (value: string, unit: string) => (unit ? `${value.replace('-', '−')} ${unit}` : value)
    return {
      id,
      type: 'choice',
      label: { en: question(e.question).replace('dagerous', 'dangerous'), de: question(d.question) },
      pick,
      // "Pick all that do": as many as apply, so no count to settle on first.
      options: e.rows.map(([label, value], i) => ({
        id: slug(plain(label)),
        label: { en: `${label}: ${amount(value, e.unit === 'damage' ? '' : e.unit === 'hp' ? 'HP' : 'armor')}`, de: `${d.rows[i]?.[0] ?? label}: ${amount(d.rows[i]?.[1] ?? value, unitDe[e.unit])}` },
      })),
    }
  }
  const groupLabels: LocalizedText[] = [
    { en: 'Useful tags', de: 'Nützliche Eigenschaften' },
    { en: 'Problematic tags', de: 'Problematische Eigenschaften' },
    { en: 'Mixed blessing tags', de: 'Zwiespältige Eigenschaften' },
  ]
  const tagChoices = ['useful-tags', 'problematic-tags', 'mixed-tags'].map((id, n) =>
    exampleChoice(id, groupLabels[n], enTags[n], deTags[n], 4, blankOption('___', '___')),
  )
  return [
    { id: 'name', type: 'fill-in', label: { en: 'Name', de: 'Name' } },
    { id: 'tags-hint', type: 'text', style: 'paragraph', text: { en: 'Give them 2–4 tags, a mix of useful, problematic and mixed blessings: "This follower is/is a ___."', de: 'Gib ihm 2–4 Eigenschaften, eine Mischung aus nützlichen, problematischen und zwiespältigen: „Dieser Gefolgsmann ist (ein) ___.“' } },
    ...tagChoices,
    { id: 'tags', type: 'fill-in', label: { en: 'Other tags (separated by commas)', de: 'Weitere Eigenschaften (durch Kommas getrennt)' } },
    { id: 'exceptional', type: 'checkbox', label: { en: '<i>exceptional</i> (the best of the best)', de: '<i>außergewöhnlich</i> (die Besten der Besten)' } },
    { id: 'group', type: 'checkbox', label: { en: '<i>group</i>', de: '<i>Gruppe</i>' } },
    table(0, 'hp-base', 1),
    table(1, 'hp-extra', 3),
    // Worked out from the picks above (src/core/followers.ts recipeStats); set by hand only where a
    // follower comes with its own numbers (an arcanum's), shown as the worked-out line on the sheet.
    { id: 'max-hp', type: 'track', label: { en: 'Max. HP', de: 'Max. HP' }, style: 'number' },
    { id: 'hp', type: 'track', label: { en: 'HP', de: 'HP' }, style: 'number' },
    table(2, 'armor-base', 1),
    table(3, 'armor-extra', 4),
    { id: 'armor', type: 'fill-in', label: { en: 'Armor', de: 'Rüstung' } },
    table(4, 'damage-die', 1),
    { id: 'damage', type: 'fill-in', label: { en: 'Weapon', de: 'Waffe' } },
    // The range tags as on the gear (Book I p. 21), to tick (2026-12-12, the user).
    {
      id: 'range',
      type: 'choice',
      label: { en: 'Range', de: 'Reichweite' },
      pick: rangeTags.length,
      options: rangeTags.map((tag) => ({ id: slug(tag.en), label: { en: `<i>${tag.en}</i>`, de: `<i>${tag.de}</i>` } })),
    },
    exampleChoice('instinct', { en: 'Instinct: what they do that causes trouble', de: 'Instinkt: was er tut, das Ärger macht' }, bullets(en, words.en.instinct), bullets(de, words.de.instinct), 1, blankOption('___', '___')),
    { id: 'moves', type: 'fill-in', label: { en: 'Moves (optional, up to 3): "The follower can/will ___"', de: 'Spielzüge (optional, bis zu 3): „Der Gefolgsmann kann/wird ___“' }, multiline: true },
    exampleChoice('cost', { en: 'Cost: what keeps them following you', de: 'Preis: was ihn dir folgen lässt' }, bullets(en, words.en.cost), bullets(de, words.de.cost), 1, blankOption('___', '___')),
    { id: 'loyalty', type: 'track', label: { en: 'Loyalty', de: 'Loyalität' }, style: 'boxes', maximum: 3 },
    // Their own gear, on lines written with the item editor like the Inventory's (2026-12-12, the user:
    // "assign actual gear to them"); theirs, not the character's load (followersOwn).
    {
      id: 'follower-gear',
      type: 'choice',
      label: { en: 'Gear', de: 'Ausrüstung' },
      pick: 5,
      followersOwn: true,
      options: [1, 2, 3, 4, 5].map((n) => ({ id: `line-${n}`, label: { en: '___', de: '___' }, blank: true })),
    },
    { id: 'gear', type: 'fill-in', label: { en: 'Other gear', de: 'Weitere Ausrüstung' }, multiline: true },
    { id: 'notes', type: 'fill-in', label: { en: 'Notes', de: 'Notizen' }, multiline: true },
  ]
}
