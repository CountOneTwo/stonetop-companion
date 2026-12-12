// A follower from an arcanum or a move (2026-12-12, the user: the cracked flute "would also gain a
// follower. Can we make this an automatic option to create this follower on the follower insert?").
// Decided: a button once it applies (the arcanum's side known, the move taken); with printed stats
// (the andalau of the flute, the mantle wraiths) it fills a new follower with them, Loyalty as printed;
// without (Shared Souls, Child of the Deeps) it starts one with the name, the rest by the book's
// recipe on the Followers insert.
import { addInsert, setBlockValue, type CharacterChange } from './characters'
import type { Block, BlockValue, Character, Entry } from './model'
import { blankTextReference, repeatCopyPrefix, valueReference } from './sheet'

export const followersInsertId = 'insert/followers'

/** What a new follower starts with, in the book language it was added in. */
export type FollowerStart = {
  /** The entry it comes from ("arcanum/dancing-wind-spirit"): offered once. */
  from: string
  /** Where it comes from, for the notes: "Dancing Wind Spirit". */
  fromName: string
  name: string
  tags: string[]
  group: boolean
  hp?: number
  armor?: number
  /** "life drain d8 (hand, ignores armor)", as printed. */
  damage?: string
  instinct?: string
  cost?: string
  moves: string[]
  /** "Special qualities: powerless in daylight". */
  notes: string[]
  loyalty?: number
}

const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const gives = /treat (it|them|him|her) as (a )?followers?|as a follower|becomes? (a|your) follower|treat(s)? (it|them) as followers?/i
const isGroup = /\btreat (them|they) as followers?|\bgroup\b/i

/** Whether a block is a rule that gives a follower ("Treat it as a follower"). */
export const givesFollower = (block: Block): boolean => block.type === 'text' && gives.test(plain(block.text.en))

/** "<b>HP</b> 8; <b>Armor</b> 0" → [["HP", "8;"], ["Armor", "0"]]: the labelled parts of a stat line. */
function labelled(html: string): [string, string][] {
  return [...html.matchAll(/<b>([^<]+)<\/b>\s*([\s\S]*?)(?=<b>|$)/g)].map((m) => [plain(m[1]), plain(m[2]).replace(/^[:\s]+/, '').replace(/[;,.]\s*$/, '')])
}

/**
 * The follower an arcanum or move gives, as far as its known part says, or undefined if it gives none.
 * `known` says which blocks may be read (an arcanum's hidden side only once revealed).
 */
export function followerOffer(entry: Entry, known: (block: Block) => boolean, language: 'en' | 'de'): FollowerStart | undefined {
  const blocks = entry.blocks.filter(known)
  const say = (text: { en: string; de?: string }) => (language === 'de' ? (text.de ?? text.en) : text.en)
  const rule = blocks.find((b) => b.type === 'text' && gives.test(plain(b.text.en)))
  if (!rule || rule.type !== 'text') return undefined
  const ruleText = plain(rule.text.en)
  const start: FollowerStart = { from: entry.id, fromName: plain(say(entry.name)), name: plain(say(entry.name)), tags: [], group: /\btreat them as followers?/i.test(ruleText), moves: [], notes: [] }
  const loyalty = /holds? (\d+) Loyalty/i.exec(ruleText)
  if (loyalty) start.loyalty = Number(loyalty[1])
  const at = blocks.indexOf(rule)
  const statsAt = blocks.findIndex((b, i) => i > at && b.type === 'stats')
  if (statsAt < 0) return start
  const stats = blocks[statsAt]
  if (stats.type !== 'stats') return start
  // The name is the heading before the stats; the tags the italic line between them.
  for (let i = statsAt - 1; i > at; i--) {
    const b = blocks[i]
    if (b.type !== 'text') continue
    if (b.style === 'heading') {
      start.name = plain(say(b.text))
      break
    }
    if (/^<i>/.test(b.text.en)) {
      start.tags = plain(say(b.text)).split(',').map((w) => w.trim()).filter(Boolean)
      if (start.tags.some((tag) => isGroup.test(tag))) start.group = true
    }
  }
  start.hp = stats.baseHp
  start.armor = stats.armor
  // The lines after the stats: labelled parts (Damage, Instinct, Cost, …) and the moves as bullets.
  for (let i = statsAt + 1; i < blocks.length; i++) {
    const b = blocks[i]
    if (b.type === 'track' || (b.type === 'text' && b.style === 'heading')) break
    if (b.type !== 'text') continue
    const en = plain(b.text.en)
    if (/^[•·]/.test(en) || b.style === 'bullet') {
      start.moves.push(plain(say(b.text)).replace(/^[•·]\s*/, ''))
      continue
    }
    const enParts = labelled(b.text.en)
    const shown = labelled(say(b.text))
    if (!enParts.length) {
      start.notes.push(plain(say(b.text)))
      continue
    }
    enParts.forEach(([label], n) => {
      const value = (shown.length === enParts.length ? shown[n] : enParts[n])[1]
      const named = shown.length === enParts.length ? shown[n][0] : label
      if (/^(HP|Armor)$/i.test(label)) {
        const extra = /\(([^)]*)\)/.exec(value)?.[1]
        if (extra && /^Armor$/i.test(label)) start.notes.push(`${named}: ${extra}`)
      } else if (/^Damage$/i.test(label)) {
        if (!/^none$/i.test(enParts[n][1])) start.damage = value
      } else if (/^Instinct$/i.test(label)) start.instinct = value
      else if (/^Cost$/i.test(label)) start.cost = value
      else start.notes.push(`${named}: ${value}`)
    })
  }
  return start
}

/** Whether the character's Followers insert has a follower from this entry already. */
export function hasFollowerFrom(values: Record<string, BlockValue>, from: string): boolean {
  const count = values[valueReference(followersInsertId, 'followers')]
  for (let n = 0; n < (typeof count === 'number' ? count : 0); n++) {
    if (values[valueReference(followersInsertId, 'from', repeatCopyPrefix('followers', n))] === from) return true
  }
  return false
}

/** The changes that add the follower to the Followers insert (attached first if it isn't). */
export function addFollower(character: Character, start: FollowerStart, notesLabel: string): CharacterChange[] {
  const changes: CharacterChange[] = []
  let current = character
  const apply = (change: CharacterChange) => {
    changes.push(change)
    current = change.character
  }
  if (!current.insertIds.includes(followersInsertId)) apply(addInsert(current, followersInsertId))
  const countReference = valueReference(followersInsertId, 'followers')
  const count = typeof current.values[countReference] === 'number' ? (current.values[countReference] as number) : 0
  const prefix = repeatCopyPrefix('followers', count)
  const at = (id: string) => valueReference(followersInsertId, id, prefix)
  apply(setBlockValue(current, countReference, count + 1))
  const set = (reference: string, value: BlockValue | undefined) => {
    if (value !== undefined && value !== '') apply(setBlockValue(current, reference, value))
  }
  set(at('from'), start.from)
  set(at('name'), start.name)
  set(at('tags'), start.tags.filter((tag) => !/^group\b|^gruppe\b/i.test(tag)).join(', '))
  if (start.group) set(at('group'), true)
  set(at('max-hp'), start.hp)
  set(at('hp'), start.hp)
  set(at('armor'), start.armor === undefined ? undefined : String(start.armor))
  set(at('damage'), start.damage)
  if (start.instinct) {
    set(at('instinct'), ['other'])
    set(blankTextReference(at('instinct'), 'other'), start.instinct)
  }
  if (start.cost) {
    set(at('cost'), ['other'])
    set(blankTextReference(at('cost'), 'other'), start.cost)
  }
  set(at('moves'), start.moves.join('\n'))
  set(at('loyalty'), start.loyalty)
  set(at('notes'), [`${notesLabel}: ${start.fromName}`, ...start.notes].join('\n'))
  return changes
}
