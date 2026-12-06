// The books' gear that isn't an entry of its own (decided 2026-12-06, the user: "I can't even find a
// sword"): the Inventory's items are entries, but the Sword, the Battleaxe, the Judge's maul or the
// Crew's gear are options in a playbook's or an insert's choices. Each becomes an item entry here, so
// the finder finds it under Gear and "Copy and change" works on it. The same thing printed in two
// playbooks (the Heavy's and the Marshal's Sword) is one entry; things that are entries already (the
// Inventory's items, the Seeker's arcana) are left out.
import type { Block, Entry, LocalizedText, TextBlock } from './model'

/** The id of the line that says where it is printed (left out of a copy). */
export const bookGearFromId = 'book-gear-from'

const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
/** "Spear, iron (close …)" → "Spear, iron"; a long label ("Helm set with … jewel." Grants …) → up to the first sentence. */
const nameOf = (label: string) =>
  plain(label)
    .replace(/\s*\(.*$/, '')
    .replace(/\.(["”]?)\s.*$/, '$1')
    .replace(/\.$/, '')
    .trim()
/** The sentences after a long label's first one ("Grants advantage to resist …"). */
const afterFirstSentence = (label: string) => /\.["”]?\s(.*)$/.exec(plain(label))?.[1] ?? ''
const slug = (text: string) => text.replace(/^the\s+/i, '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** What comes after the name: the rest of the label and the option's first text ("iron (close, +1 damage)"). */
function detailsOf(label: string, after: string | undefined): string {
  const bracket = label.indexOf('(')
  const rest = bracket >= 0 ? label.slice(bracket) : afterFirstSentence(label)
  return [rest.trim(), after ?? ''].filter(Boolean).join(' ').trim()
}

export function bookGearEntries(entries: Entry[]): Entry[] {
  const taken = new Set(entries.filter((e) => e.kind === 'item' || e.kind === 'arcanum').map((e) => slug(nameOf(e.name.en))))
  const found = new Map<string, { entry: Entry; from: LocalizedText[] }>()
  for (const source of entries) {
    if ((source.kind !== 'playbook' && source.kind !== 'insert') || source.source.type !== 'book') continue
    const book = source.source
    const visit = (blocks: Block[] | undefined) => {
      for (const block of blocks ?? []) {
        if (block.type !== 'choice') continue
        for (const option of block.options) {
          visit(option.details)
          if (!option.load || option.blank) continue
          const name: LocalizedText = { en: nameOf(option.label.en), ...(option.label.de ? { de: nameOf(option.label.de) } : {}) }
          if (!name.en || taken.has(slug(name.en)) || taken.has(slug(name.en.replace(/,.*$/, '')))) continue
          const first = option.details?.[0]
          const after = first?.type === 'text' ? first.text : undefined
          const en = detailsOf(option.label.en, after?.en)
          const de = option.label.de ? detailsOf(option.label.de, after?.de ?? after?.en) : undefined
          const id = `item/book-gear-${slug(name.en)}`
          // One entry per name (the Ranger's Composite bow is the Marshal's, its tags cut short in the source).
          const key = id
          const known = found.get(key)
          if (known) {
            if (!known.from.some((f) => f.en === source.name.en)) known.from.push(source.name)
            continue
          }
          found.set(key, {
            entry: {
              id,
              kind: 'item',
              source: { type: 'book', book: book.book, ...(book.page ? { page: book.page } : {}) },
              name,
              tags: ['special-possession'],
              links: [],
              blocks: [{ id: 'item', type: 'item', load: option.load, ...(en ? { details: { en, ...(de ? { de } : {}) } } : {}) }],
            },
            from: [source.name],
          })
        }
      }
    }
    visit(source.blocks)
  }
  return [...found.values()].map(({ entry, from }) => ({
    ...entry,
    blocks: [
      ...entry.blocks,
      {
        id: bookGearFromId,
        type: 'text',
        style: 'hint',
        appExtra: true,
        text: { en: `From: ${from.map((f) => f.en).join(', ')}`, de: `Aus: ${from.map((f) => f.de ?? f.en).join(', ')}` },
      } satisfies TextBlock,
    ],
  }))
}
