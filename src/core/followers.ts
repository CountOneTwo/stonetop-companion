// The followers an insert gives, summed up the same way for the Sheet tab (decided 2026-12-06): name,
// HP, Loyalty, armor, damage (with its weapon and tags), their main tags, their instinct, their cost (what keeps them loyal), and for the
// Crew their own load and the individuals named; for the Initiates also their moves and the rites
// picked (decided 2026-12-06). Three kinds of sheet, read each in its own way:
//   - a sheet with a type to pick (Animal Companion): numbers worked out by `followerStats`;
//   - ready-made followers with a box each (Initiates of Danu): only the ones marked;
//   - one group with its own numbers (Crew).
import { followerStats } from './companion'
import { followersCarry, isWeapon, totalLoad, trackMaximum } from './load'
import { customItemOf, detailsOf, lineReference } from './customItems'
import { hintEffects, hintsOn } from './insertHints'
import type { Block, BlockValue, CheckboxBlock, ChoiceBlock, Entry, LocalizedText, StatsBlock, TextBlock, TrackBlock } from './model'
import { blankTextReference, pickedOptions, repeatCopyPrefix, timesTicked, trackValue, valueReference } from './sheet'

export type FollowerCard = {
  key: string
  name: LocalizedText
  /** The HP track to change, with its maximum (worked out where the sheet leaves it open). */
  hp?: TrackBlock
  loyalty?: TrackBlock
  /** Where the tracks' values are stored. */
  entryId: string
  /** One follower of several on the same insert (the Followers insert): where its values sit. */
  prefix?: string
  armor?: number
  /** "d6+2" */
  damage?: string
  /** What they fight with: "bronze knife"; the Crew's weapons from their gear. */
  weapons: LocalizedText[]
  damageTags: LocalizedText[]
  /** Their tags (traits picked, tags printed, exceptional). */
  tags: LocalizedText[]
  /** What they carry, the Followers insert's gear lines ("Spear (close, thrown)"). */
  gear?: LocalizedText[]
  /** The Crew's own load (◇). */
  load?: number
  /** The Crew's individuals: name and tag. */
  individuals: LocalizedText[]
  /** Their instinct, picked or printed ("to get distracted"). */
  instinct?: LocalizedText
  /** Their own moves as printed (the Initiates: "Speak with birds"). */
  moves: LocalizedText[]
  /** The rites picked (the Initiates: "rites of ecstasy" → "ecstasy"). */
  rites?: LocalizedText
  /** Their cost, picked or printed: paying it earns Loyalty (Strengthen Your Bond). */
  cost?: LocalizedText
  /**
   * How the Crew's numbers are worked out (step 10.6, the ⓘ on its card): the printed value first (no
   * name), then each move or piece of gear that adds to it; the damage die as printed and the moves that
   * change it; each ◇ thing they carry.
   */
  why?: { hp: WhyPart[]; armor: WhyPart[]; damage: { printed?: string; moves: LocalizedText[] }; load?: WhyPart[] }
}

/** One part of a worked-out number: the printed value (no name), or what adds to it. */
export type WhyPart = { name?: LocalizedText; amount: number }

const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const same = (text: string): LocalizedText => ({ en: text, de: text })
const italics = (html = '') => [...html.matchAll(/<i>([^<]+)<\/i>/g)].flatMap((m) => m[1].split(',').map((w) => w.trim()).filter(Boolean))
function pairUp(en: string[], de: string[]): LocalizedText[] {
  return en.map((word, i) => (de.length === en.length ? { en: word, de: de[i] } : { en: word }))
}
const find = <T extends Block['type']>(blocks: Block[], id: string, type: T) => blocks.find((b) => b.id === id && b.type === type) as Extract<Block, { type: T }> | undefined

/** What is picked in a choice, as text: a write-in line gives what is written on it. */
function pickedLabels(entry: Entry, choice: ChoiceBlock, values: Record<string, BlockValue>, prefix = ''): LocalizedText[] {
  const reference = valueReference(entry.id, choice.id, prefix)
  return pickedOptions(values[reference], choice).flatMap((id) => {
    const option = choice.options.find((o) => o.id === id)
    if (!option) return []
    if (option.blank) {
      const written = values[blankTextReference(reference, option.id)]
      if (typeof written !== 'string' || !written.trim()) return []
      return [option.label.en.trim() === '___' ? same(written.trim()) : { en: option.label.en.replace('___', written.trim()), ...(option.label.de ? { de: option.label.de.replace('___', written.trim()) } : {}) }]
    }
    return [{ en: plain(option.label.en), ...(option.label.de ? { de: plain(option.label.de) } : {}) }]
  })
}

/** The instinct picked on a sheet with an Instinct list (Animal Companion, Crew). */
function instinctOf(entry: Entry, values: Record<string, BlockValue>): LocalizedText | undefined {
  const choice = find(entry.blocks, 'instinct', 'choice')
  return choice ? pickedLabels(entry, choice, values)[0] : undefined
}

/** The cost picked on a sheet with a Cost list (Animal Companion, Crew). */
function costOf(entry: Entry, values: Record<string, BlockValue>): LocalizedText | undefined {
  const choice = find(entry.blocks, 'cost', 'choice')
  return choice ? pickedLabels(entry, choice, values)[0] : undefined
}

/** Animal Companion: name written (or the type), numbers worked out, traits that are tags. */
function companionCard(entry: Entry, values: Record<string, BlockValue>): FollowerCard | undefined {
  const stats = followerStats(entry, values)
  const typeChoice = find(entry.blocks, 'type', 'choice')
  if (!stats || !typeChoice) return undefined
  const typeId = pickedOptions(values[valueReference(entry.id, typeChoice.id)], typeChoice)[0]
  const type = typeChoice.options.find((o) => o.id === typeId)
  const written = values[valueReference(entry.id, 'name')]
  const typeName = (text = '') => plain(text).replace(/\s*\(.*$/, '')
  const traits = type?.details?.find((b): b is ChoiceBlock => b.type === 'choice')
  // Only the traits that are tags (printed in italics), not "+4 HP" and the like: those are in the numbers.
  const tags = traits ? pickedLabels(entry, { ...traits, options: traits.options.filter((o) => o.blank || /^<i>/.test(o.label.en)) }, values) : []
  const legend = entry.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && /beast-of-legend/.test(b.id))
  if (legend && pickedOptions(values[valueReference(entry.id, legend.id)], legend).some((id) => /exceptional/.test(id))) tags.push({ en: 'exceptional', de: 'außergewöhnlich' })
  const hp = find(entry.blocks, 'hp', 'track')
  return {
    key: entry.id,
    entryId: entry.id,
    name: typeof written === 'string' && written.trim() ? same(written.trim()) : { en: typeName(type?.label.en), ...(type?.label.de ? { de: typeName(type.label.de) } : {}) },
    hp: hp && { ...hp, maximum: stats.hp },
    loyalty: find(entry.blocks, 'loyalty', 'track'),
    armor: stats.armor,
    damage: stats.damage,
    weapons: [],
    damageTags: stats.tags,
    tags,
    individuals: [],
    instinct: instinctOf(entry, values),
    cost: costOf(entry, values),
    moves: [],
  }
}

/** Initiates of Danu: each follower marked, as printed. */
function readyMadeCards(entry: Entry, values: Record<string, BlockValue>): FollowerCard[] {
  return entry.blocks
    .filter((b): b is CheckboxBlock => b.type === 'checkbox' && b.id.endsWith('/picked'))
    .filter((box) => timesTicked(values[valueReference(entry.id, box.id)], box.startsChecked) > 0)
    .map((box) => {
      const id = box.id.replace(/\/picked$/, '')
      const stats = find(entry.blocks, `${id}/stats`, 'stats') as StatsBlock | undefined
      const damage = find(entry.blocks, `${id}/damage`, 'text') as TextBlock | undefined
      const tags = find(entry.blocks, `${id}/tags`, 'text') as TextBlock | undefined
      const instinct = find(entry.blocks, `${id}/instinct`, 'text') as TextBlock | undefined
      const cost = find(entry.blocks, `${id}/cost`, 'text') as TextBlock | undefined
      const afterLabel = (html = '') => plain(html).replace(/^\S+\s+/, '')
      const moves = entry.blocks.filter((b): b is TextBlock => b.type === 'text' && b.style === 'bullet' && b.id.startsWith(`${id}/move`))
      const rites = entry.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id.startsWith(`${id}/line`) && /rites/i.test(b.label.en))
      // "<b>Damage</b> bronze knife d4 (<i>hand</i>)": the weapon is what stands before the die.
      const weapon = (html = '') => plain(html).replace(/^\S+\s+/, '').replace(/\s*d\d+.*$/, '')
      const bracket = (html = '') => italics(/\(([^)]*)\)/.exec(html)?.[1] ?? '')
      return {
        key: box.id,
        entryId: entry.id,
        name: box.label,
        hp: find(entry.blocks, `${id}/hp`, 'track'),
        loyalty: find(entry.blocks, `${id}/loyalty`, 'track'),
        armor: stats?.armor,
        damage: stats?.damageDie,
        weapons: damage ? [{ en: weapon(damage.text.en), ...(damage.text.de ? { de: weapon(damage.text.de) } : {}) }] : [],
        damageTags: damage ? pairUp(bracket(damage.text.en), bracket(damage.text.de)) : [],
        tags: tags ? pairUp(italics(tags.text.en), italics(tags.text.de)) : [],
        individuals: [],
        instinct: instinct ? { en: afterLabel(instinct.text.en), ...(instinct.text.de ? { de: afterLabel(instinct.text.de) } : {}) } : undefined,
        moves: moves.map((m) => ({ en: plain(m.text.en), ...(m.text.de ? { de: plain(m.text.de) } : {}) })),
        rites: rites ? pickedLabels(entry, rites, values)[0] : undefined,
        cost: cost ? { en: afterLabel(cost.text.en), ...(cost.text.de ? { de: afterLabel(cost.text.de) } : {}) } : undefined,
      }
    })
}

/** Crew: one group, its tags picked, its own gear and load, the individuals named. */
function groupCard(entry: Entry, values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined): FollowerCard | undefined {
  const stats = find(entry.blocks, 'stats', 'stats') as StatsBlock | undefined
  if (!stats?.baseHp) return undefined
  const gear = followersCarry(entry, values, entryOf)
  // Veteran Crew and Heroes to the Last, where applied (step 8.2): + HP each, a bigger damage die.
  const states = hintsOn(entry.id, values, entryOf)
  const changed = hintEffects(states, stats.damageDie)
  const applied = states.filter((st) => st.state === 'applied' && st.hint.apply)
  const moveName = (id: string): LocalizedText => entryOf(id)?.name ?? same(id)
  const armorOf = (thing: { name: LocalizedText }) => Number(/\+?(\d+) armor/.exec(plain(thing.name.en))?.[1] ?? 0)
  // Armor from their gear: "Shield (+1 armor …)", "Thick hides (1 armor, warm)".
  const armorFromGear = gear.reduce((sum, thing) => sum + Number(/\+?(\d+) armor/.exec(plain(thing.name.en))?.[1] ?? 0), 0)
  const tagsChoice = find(entry.blocks, 'tags', 'choice')
  const tags = tagsChoice ? pickedLabels(entry, tagsChoice, values) : []
  const exceptional = find(entry.blocks, 'exceptional', 'checkbox')
  if (exceptional && timesTicked(values[valueReference(entry.id, exceptional.id)]) > 0) tags.push({ en: 'exceptional', de: 'außergewöhnlich' })
  const weaponName = (text: LocalizedText): LocalizedText => {
    const name = (s = '') => plain(s).replace(/\s*[,(].*$/, '')
    return { en: name(text.en), ...(text.de ? { de: name(text.de) } : {}) }
  }
  const repeat = entry.blocks.find((b) => b.type === 'repeat' && b.id === 'individuals')
  const individuals: LocalizedText[] = []
  if (repeat?.type === 'repeat') {
    const copies = values[valueReference(entry.id, repeat.id)]
    for (let n = 0; n < (typeof copies === 'number' ? copies : 0); n++) {
      const prefix = repeatCopyPrefix(repeat.id, n)
      const label = (id: string) => {
        const choice = repeat.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === id)
        return choice ? pickedLabels(entry, choice, values, prefix)[0] : undefined
      }
      const name = label('name')
      const tag = label('tag')
      if (!name && !tag) continue
      const join = (lang: 'en' | 'de') => [name?.[lang] ?? name?.en ?? '?', tag ? `(${tag[lang] ?? tag.en})` : ''].join(' ').trim()
      individuals.push({ en: join('en'), de: join('de') })
    }
  }
  return {
    key: entry.id,
    entryId: entry.id,
    name: entry.name,
    hp: find(entry.blocks, 'hp', 'track') && { ...find(entry.blocks, 'hp', 'track')!, maximum: stats.baseHp + changed.hp },
    loyalty: find(entry.blocks, 'loyalty', 'track'),
    armor: (stats.armor ?? 0) + armorFromGear,
    damage: changed.die,
    weapons: gear.filter((thing) => thing.weapon).map((thing) => weaponName(thing.name)),
    damageTags: [],
    tags,
    load: totalLoad(gear),
    individuals,
    instinct: instinctOf(entry, values),
    cost: costOf(entry, values),
    moves: [],
    why: {
      hp: [{ amount: stats.baseHp }, ...applied.filter((st) => st.hint.apply!.hp).map((st) => ({ name: moveName(st.hint.move), amount: st.hint.apply!.hp! }))],
      armor: [{ amount: stats.armor ?? 0 }, ...gear.filter((thing) => armorOf(thing) > 0).map((thing) => ({ name: weaponName(thing.name), amount: armorOf(thing) }))],
      damage: { printed: stats.damageDie, moves: [...new Set(applied.filter((st) => st.hint.apply!.damageDie || st.hint.apply!.damageStep).map((st) => st.hint.move))].map(moveName) },
      load: gear.filter((thing) => thing.load > 0).map((thing) => ({ name: thing.written !== undefined ? same(thing.written) : weaponName(thing.name), amount: thing.load })),
    },
  }
}

/** "Able-bodied: 6 HP" → its name and 6; "They are <i>tiny</i>: −2 HP" → −2. */
function amountIn(label: LocalizedText, unit: RegExp): WhyPart | undefined {
  const match = new RegExp(`([−+-]?\\d+)\\s*${unit.source}`).exec(plain(label.en))
  if (!match) return undefined
  const name = (text = '') => plain(text).replace(/:[^:]*$/, '')
  return { name: { en: name(label.en), ...(label.de ? { de: name(label.de) } : {}) }, amount: Number(match[1].replace('−', '-')) }
}

/** A follower's Max HP and Armor on the Followers insert, and how they come about. */
export type RecipeStats = { maxHp?: number; hpWhy: WhyPart[]; armor?: number; armorWhy: WhyPart[]; hpByHand: boolean; armorByHand: boolean }

const asWritten: LocalizedText = { en: 'set by hand', de: 'von Hand gesetzt' }

/**
 * Max HP and Armor of one follower on the Followers insert (2026-12-12, the user: "why do I need to pick
 * max health or armor myself"): added up from the picks ("Able-bodied: 6 HP" + "They are large: +4 HP"),
 * unless a number was set by hand (a follower an arcanum gives comes with its own).
 */
export function recipeStats(entry: Entry, repeat: Extract<Block, { type: 'repeat' }>, values: Record<string, BlockValue>, prefix: string): RecipeStats {
  const value = (id: string) => values[valueReference(entry.id, id, prefix)]
  const choice = (id: string) => repeat.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === id)
  const parts = (ids: string[], unit: RegExp) =>
    ids.flatMap((id) => {
      const block = choice(id)
      return block ? pickedLabels(entry, block, values, prefix).flatMap((label) => amountIn(label, unit) ?? []) : []
    })
  const hpParts = parts(['hp-base', 'hp-extra'], /HP/)
  const armorParts = parts(['armor-base', 'armor-extra'], /(armor|Rüstung)/)
  const byHand = trackValue(value('max-hp'), { id: 'max-hp', type: 'track', label: same(''), style: 'number' })
  const armorText = typeof value('armor') === 'string' ? (value('armor') as string).trim() : ''
  const armorWritten = /^\d+$/.test(armorText) ? Number(armorText) : undefined
  const total = (list: WhyPart[]) => list.reduce((sum, part) => sum + part.amount, 0)
  return {
    maxHp: byHand > 0 ? byHand : hpParts.length ? Math.max(1, total(hpParts)) : undefined,
    hpWhy: byHand > 0 ? [{ name: asWritten, amount: byHand }] : hpParts,
    armor: armorWritten ?? (armorParts.length ? total(armorParts) : undefined),
    armorWhy: armorWritten !== undefined ? [{ name: asWritten, amount: armorWritten }] : armorParts,
    hpByHand: byHand > 0,
    armorByHand: armorWritten !== undefined,
  }
}

/** The Max HP and Armor of the follower at a prefix, if the entry is the Followers insert. */
export function recipeStatsAt(entry: Entry | undefined, values: Record<string, BlockValue>, prefix: string): RecipeStats | undefined {
  const repeat = entry?.blocks.find((b) => b.type === 'repeat' && b.id === 'followers')
  return entry && prefix && repeat?.type === 'repeat' ? recipeStats(entry, repeat, values, prefix) : undefined
}

/** A gear item's details without markup or the brackets around them. */
const bare = (html: string) => plain(html).replace(/^\(\s*|\s*\)$/g, '')

/** The things written on a follower's gear lines, each with its tags ("Spear", "close, thrown"). */
function followerGear(entry: Entry, values: Record<string, BlockValue>, prefix: string): { name: LocalizedText; tags?: LocalizedText }[] {
  const reference = valueReference(entry.id, 'follower-gear', prefix)
  return [1, 2, 3, 4, 5].flatMap((n) => {
    const item = customItemOf(values, lineReference(reference, `line-${n}`))
    if (!item?.name.trim()) return []
    const details = detailsOf(item)
    return [{ name: same(item.name.trim()), ...(details ? { tags: { en: bare(details.en), ...(details.de ? { de: bare(details.de) } : {}) } } : {}) }]
  })
}

/**
 * The Followers insert (2026-12-12, the user): as many followers as written up, each by the book's
 * recipe. Max HP and armor are what the questions give (the parts in `why`), unless written by hand;
 * the damage die is the one picked (or written with the weapon, as the sheet had it before).
 */
function recipeCards(entry: Entry, repeat: Extract<Block, { type: 'repeat' }>, values: Record<string, BlockValue>): FollowerCard[] {
  const copies = values[valueReference(entry.id, repeat.id)]
  const cards: FollowerCard[] = []
  for (let n = 0; n < (typeof copies === 'number' ? copies : 0); n++) {
    const prefix = repeatCopyPrefix(repeat.id, n)
    const value = (id: string) => values[valueReference(entry.id, id, prefix)]
    const written = (id: string) => (typeof value(id) === 'string' ? (value(id) as string).trim() : '')
    const picked = (id: string) => {
      const choice = repeat.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === id)
      return choice ? pickedLabels(entry, choice, values, prefix) : []
    }
    const ticked = (id: string) => timesTicked(value(id)) > 0
    const stats = recipeStats(entry, repeat, values, prefix)
    const maxHp = stats.maxHp
    const gear = followerGear(entry, values, prefix)
    // The weapon written, or else the first weapon among their gear, with its tags.
    const gearWeapon = gear.find((thing) => thing.tags && isWeapon(`(${thing.tags.en})`))
    const weaponText = written('damage') || (gearWeapon ? `${gearWeapon.name.en} (${gearWeapon.tags?.en ?? ''})` : '')
    const die = /\bd\d+(?:[+-]\d+)?/.exec(plain(picked('damage-die')[0]?.en ?? ''))?.[0] ?? /\b\d*d\d+(?:[+-]\d+)?/i.exec(weaponText)?.[0]
    const weapon = weaponText.replace(/\b\d*d\d+(?:[+-]\d+)?/i, '').replace(/\s*\(.*$/, '').trim()
    const writtenTags = (/\(([^)]*)\)/.exec(weaponText)?.[1] ?? '').split(',').map((w) => w.trim()).filter(Boolean).map(same)
    const weaponTags = written('damage') || !gearWeapon?.tags ? writtenTags : gearTags(gearWeapon.tags)
    // Range ticked on the form, before the tags written with the weapon (none twice).
    const range = picked('range')
    const damageTags = [...range, ...weaponTags.filter((tag) => !range.some((r) => r.en === tag.en || r.de === tag.en))]
    const tags = [...picked('useful-tags'), ...picked('problematic-tags'), ...picked('mixed-tags')]
    // What was written as tags before the lists (one line, commas).
    for (const word of written('tags').split(',').map((w) => w.trim()).filter(Boolean)) tags.push(same(word))
    if (ticked('exceptional')) tags.push({ en: 'exceptional', de: 'außergewöhnlich' })
    if (ticked('group')) tags.push({ en: 'group', de: 'Gruppe' })
    const name = written('name')
    const instinct = picked('instinct')[0] ?? (typeof value('instinct') === 'string' && written('instinct') ? same(written('instinct')) : undefined)
    const cost = picked('cost')[0] ?? (typeof value('cost') === 'string' && written('cost') ? same(written('cost')) : undefined)
    const moves = written('moves').split(/\r?\n/).map((line) => line.replace(/^[•*-]\s*/, '').trim()).filter(Boolean).map(same)
    if (!name && !tags.length && !maxHp && !die && !instinct && !cost && !gear.length) continue
    const hp = find(repeat.blocks, 'hp', 'track')
    cards.push({
      key: prefix,
      entryId: entry.id,
      prefix,
      name: name ? same(name) : { en: `Follower ${n + 1}`, de: `Gefolgsmann ${n + 1}` },
      hp: hp && { ...hp, ...(maxHp !== undefined ? { maximum: maxHp } : {}) },
      loyalty: find(repeat.blocks, 'loyalty', 'track'),
      armor: stats.armor,
      damage: die,
      weapons: weapon ? [same(weapon)] : [],
      damageTags,
      ...(gear.length ? { gear: gear.map((thing) => (thing.tags ? { en: `${thing.name.en} (${thing.tags.en})`, de: `${thing.name.en} (${thing.tags.de ?? thing.tags.en})` } : thing.name)) } : {}),
      tags,
      individuals: [],
      instinct,
      moves,
      cost,
      why: {
        hp: stats.hpWhy,
        armor: stats.armorWhy,
        damage: { printed: die, moves: [] },
      },
    })
  }
  return cards
}

/** A gear item's tags, each on its own ("close, thrown" → "close", "thrown"). */
function gearTags(tags: LocalizedText): LocalizedText[] {
  const en = tags.en.split(',').map((w) => w.trim()).filter(Boolean)
  const de = (tags.de ?? tags.en).split(',').map((w) => w.trim())
  return en.map((word, i) => ({ en: word, de: de[i] || word }))
}

/** The follower cards an insert gives, for the Sheet tab; none if it has no followers (or none picked yet). */
export function followerCards(entry: Entry, values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined): FollowerCard[] {
  const repeat = entry.blocks.find((b) => b.type === 'repeat' && b.id === 'followers')
  if (repeat?.type === 'repeat') return recipeCards(entry, repeat, values)
  if (entry.blocks.some((b) => b.type === 'checkbox' && b.id.endsWith('/picked'))) return readyMadeCards(entry, values)
  const companion = companionCard(entry, values)
  if (companion) return [companion]
  const group = groupCard(entry, values, entryOf)
  return group ? [group] : []
}

/** Whether an insert is a follower sheet (has HP to track): its Sheet card shows follower cards. */
export function isFollowerSheet(entry: Entry): boolean {
  if (entry.blocks.some((b) => b.type === 'repeat' && b.id === 'followers')) return true
  return entry.blocks.some((b) => b.type === 'track' && (b.id === 'hp' || b.id.endsWith('/hp'))) && entry.blocks.some((b) => b.type === 'track' && /loyalty$/.test(b.id))
}

/**
 * A follower's attack, to roll its damage (2026-12-12, the user: "roll damage for followers"): the die as
 * worked out ("d6+2"), a name for the result ("Wolf: bronze knife"), and the piercing printed in its
 * damage tags ("1 piercing"). Undefined when the follower has no damage die.
 */
export function followerAttack(card: FollowerCard): { die: string; name: LocalizedText; piercing?: number } | undefined {
  if (!card.damage) return undefined
  const weapon = card.load === undefined ? card.weapons[0] : undefined
  const named = (lang: 'en' | 'de') => {
    const who = lang === 'de' ? (card.name.de ?? card.name.en) : card.name.en
    const what = weapon ? (lang === 'de' ? (weapon.de ?? weapon.en) : weapon.en) : ''
    return what ? `${who}: ${what}` : who
  }
  const pierce = card.damageTags.map((tag) => /(\d+)\s*(piercing|durchschlagend|panzerbrechend)/i.exec(tag.en)).find((m) => m)
  return { die: card.damage, name: { en: named('en'), de: named('de') }, ...(pierce ? { piercing: Number(pierce[1]) } : {}) }
}

/** A follower on the GM's Players overview (2026-12-12, the user): its card and its HP to change there. */
export type FollowerLine = { card: FollowerCard; hp?: { reference: string; value: number; maximum?: number } }

/** Every follower a character has, from the follower inserts attached (Animal Companion, Initiates, Crew). */
export function followersOf(insertIds: string[], values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined, level = 1): FollowerLine[] {
  return insertIds
    .map(entryOf)
    .filter((entry): entry is Entry => !!entry && isFollowerSheet(entry))
    .flatMap((entry) => followerCards(entry, values, entryOf))
    .map((card) => {
      if (!card.hp) return { card }
      const reference = valueReference(card.entryId, card.hp.id, card.prefix)
      const maximum = trackMaximum(card.hp, values, level)
      const value = Math.min(trackValue(values[reference], card.hp), maximum ?? Infinity)
      return { card, hp: { reference, value, ...(maximum !== undefined ? { maximum } : {}) } }
    })
}
