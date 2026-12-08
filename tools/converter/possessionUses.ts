// Uses on playbook possessions (decided 2026-12-08, the user; OPEN_QUESTIONS 92 c, BUILD_PLAN 9.1).
// A possession printed with "(○○○ uses)" or a thing in its text with "(○○ uses, …" / "(○○○○○ hours, …"
// (Hidden stash, Books & scrolls, Holy relics, Hideouts, Lay of the land, Collected offerings, the
// workshops' skins of fine whisky, the lanterns) gets a row of ○ to tick, like the Inventory's items;
// the circles are taken out of the text there. Runs after usesCircles (the source prints them as ◇).
import type { Block, ChoiceOption, Entry, LocalizedText, TrackBlock } from '../../src/core/model'
import { slug } from './inline'

const unitDe: Record<string, string> = { uses: 'Anwendungen', hours: 'Stunden' }
const unitEn: Record<string, string> = { uses: 'Uses', hours: 'Hours' }

/** "skins of fine whisky", "◇ a lantern" → "Skins of fine whisky", "Lantern". */
function thingName(phrase: string): string {
  const name = phrase
    .replace(/<[^>]+>/g, '')
    .replace(/◇/g, '')
    .trim()
    .replace(/^(a|an|ein|eine|einen)\s+/i, '')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** A label's "(○○○ uses)" at its end: the count and the label without it. */
const labelUses = /\s*\((○+) (uses|hours|Anwendungen|Stunden)\)\s*$/
/** "thing (○○ uses, more…)" or "thing (○○ uses)" inside a text. */
const textUses = /([^,;:()]+?)\s*\((○+) (uses|hours|Anwendungen|Stunden)(,\s*|\))/g

function track(id: string, count: number, label: LocalizedText): TrackBlock {
  return { id, type: 'track', label, style: 'boxes', shape: 'circle', maximum: count }
}

function strip(text: string): string {
  return text.replace(textUses, (_all, thing: string, _c: string, _u: string, end: string) => (end === ')' ? thing : `${thing} (`)).replace(/\(\s*\)/g, '')
}

function visitOption(option: ChoiceOption, prefix: string): void {
  const details: Block[] = option.details ?? []
  const added: TrackBlock[] = []
  const own = labelUses.exec(option.label.en)
  if (own) {
    const unit = own[2]
    added.push(track(`${prefix}/uses`, own[1].length, { en: unitEn[unit], de: unitDe[unit] }))
    option.label = { en: option.label.en.replace(labelUses, ''), ...(option.label.de ? { de: option.label.de.replace(labelUses, '') } : {}) }
  }
  for (const block of details) {
    if (block.type !== 'text') continue
    const en = [...block.text.en.matchAll(textUses)]
    if (!en.length) continue
    const de = block.text.de ? [...block.text.de.matchAll(textUses)] : []
    en.forEach((match, n) => {
      const name = thingName(match[1])
      const unit = match[3]
      const deName = de.length === en.length ? thingName(de[n][1]) : undefined
      added.push(track(`${prefix}/uses-${slug(name)}`, match[2].length, { en: `${name}: ${unit}`, ...(deName ? { de: `${deName}: ${unitDe[unit]}` } : {}) }))
    })
    block.text = { en: strip(block.text.en), ...(block.text.de ? { de: strip(block.text.de) } : {}) }
  }
  if (added.length) option.details = [...details, ...added]
}

function visit(blocks: Block[] | undefined): void {
  for (const block of blocks ?? []) {
    if (block.type !== 'choice' || !block.addsToInventory) continue
    for (const option of block.options) {
      visitOption(option, `${block.id}/${option.id}`)
      visitNested(option.details)
    }
  }
}

/** Choices inside an option (a workshop's kinds) belong to the possession too. */
function visitNested(blocks: Block[] | undefined): void {
  for (const block of blocks ?? []) {
    if (block.type !== 'choice') continue
    for (const option of block.options) {
      visitOption(option, `${block.id}/${option.id}`)
      visitNested(option.details)
    }
  }
}

/** Gives a playbook's possessions with uses or hours their rows to tick. */
export function possessionUses(entry: Entry): void {
  if (entry.kind !== 'playbook') return
  visit(entry.blocks)
}
