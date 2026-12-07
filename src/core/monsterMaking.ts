// Making a monster (step 6.5, decided 2026-12-06, the user; Book I p. 392–403): the book's 11 steps,
// guided like character creation, with HP, armor and damage worked out from the book's tables and the
// answers (the reasoning shown, the numbers editable), and a quick mode (concept + HP, armor, damage:
// "if you're improvising a monster during play"). The answers are kept on the entry (`making`), so
// "Edit" opens the steps again; the entry itself is written in the book's monster format, with a
// `stats` block the GM screen uses (opponents, board cards). No saving here.
import type { DamageRoll, Entry, LocalizedText, StatsBlock, TextBlock } from './model'
import { customId } from './libraryEntries'
import { germanTag } from './customItems'
import type { AttackExtra, AttackNature, HpExtra, MakingEffect, MakingOption, MonsterType, Organization, Range, Size } from './monsterTypes'

export type AttackAnswers = {
  name: LocalizedText
  ranges: Range[]
  nature: AttackNature[]
  extras: AttackExtra[]
  /** The damage changed by hand (then the worked-out one is only shown). */
  edited?: DamageRoll
  /** The size whose range suggestion was taken (or that a type's ranges already allow for). */
  rangeFor?: Size
}

export type MonsterAnswers = {
  quick: boolean
  /** The step reached (a half-made monster opens there). */
  step: number
  concept: string
  typeId?: string
  /** What was picked from the type's tables, by table id. */
  picks: Record<string, string[]>
  name: string
  organization: Organization
  size: Size
  nature: string[]
  notable: string[]
  /** Own tags, comma-separated. */
  ownTags: string
  hpExtras: HpExtra[]
  /** HP from the type's picks (a corrupted being's unnatural resilience). */
  hpBonus: number
  /** HP changed by hand. */
  hp?: number
  armorBase: number
  armorExtras: ('shield' | 'skilled')[]
  armorBonus: number
  /** Exceptions after the armor ("0 vs. iron"). */
  armorNote: LocalizedText
  armor?: number
  attacks: AttackAnswers[]
  qualities: LocalizedText[]
  instinct: LocalizedText
  moves: LocalizedText[]
  description: string
  interesting: string
  useful: string
  /** Lore or player-facing moves ("When you lock eyes with the swyn, roll…"). */
  lore: string
}

export const organizations: Organization[] = ['horde', 'group', 'solitary']
export const sizes: Size[] = ['tiny', 'small', 'human', 'large', 'huge']
export const natures = ['spirit', 'fae', 'construct', 'corrupted', 'primordial', 'undead']
export const notables = ['hoarder', 'cautious', 'cunning', 'devious', 'terrifying', 'stealthy', 'magical', 'organized']
export const hpExtras: HpExtra[] = ['tough', 'fated', 'animated', 'noVitals']
export const armorBases = [0, 1, 2, 3, 4]
export const ranges: Range[] = ['hand', 'close', 'reach', 'near', 'far']
export const attackNatures: AttackNature[] = ['area', 'weak', 'vicious', 'relentless', 'grabby', 'slice', 'tear', 'ignores', 'crude']
export const attackExtras: AttackExtra[] = ['strong', 'deft', 'notPhysical', 'ancient', 'abhors']

/** The steps: the book's 11, or the quick four. */
export const fullSteps = ['concept', 'name', 'tags', 'hp', 'armor', 'damage', 'qualities', 'instinct', 'moves', 'description', 'optional'] as const
export const quickSteps = ['concept', 'hp', 'armor', 'damage'] as const
export type MakingStep = (typeof fullSteps)[number]
export const stepsOf = (answers: MonsterAnswers): readonly MakingStep[] => (answers.quick ? quickSteps : fullSteps)

const empty: LocalizedText = { en: '' }
export const newAttack = (): AttackAnswers => ({ name: { en: '' }, ranges: ['close'], nature: [], extras: [] })

export function newAnswers(quick = false): MonsterAnswers {
  return {
    quick, step: 0, concept: '', picks: {}, name: '', organization: 'group', size: 'human', nature: [], notable: [], ownTags: '',
    hpExtras: [], hpBonus: 0, armorBase: 0, armorExtras: [], armorBonus: 0, armorNote: empty, attacks: [newAttack()],
    qualities: [], instinct: empty, moves: [], description: '', interesting: '', useful: '', lore: '',
  }
}

// --- The numbers ---------------------------------------------------------------------------------

/** One line of the reasoning: a key for the interface text and what it adds. */
export type Part = { key: string; amount: string }
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)

const hpOfOrganization: Record<Organization, number> = { horde: 3, group: 6, solitary: 12 }
const hpOfSize: Record<Size, number> = { tiny: -2, small: 0, human: 0, large: 4, huge: 8 }
const hpOfExtra: Record<HpExtra, number> = { tough: 4, fated: 2, animated: 4, noVitals: 3 }

/** Maximum HP (Book I p. 396): how it fights, its size, what else applies. */
export function hpOf(a: MonsterAnswers): { worked: number; value: number; parts: Part[] } {
  const parts: Part[] = [{ key: `org.${a.organization}`, amount: String(hpOfOrganization[a.organization]) }]
  if (hpOfSize[a.size]) parts.push({ key: `size.${a.size}`, amount: signed(hpOfSize[a.size]) })
  for (const extra of hpExtras.filter((x) => a.hpExtras.includes(x))) parts.push({ key: `hp.${extra}`, amount: signed(hpOfExtra[extra]) })
  if (a.hpBonus) parts.push({ key: 'type', amount: signed(a.hpBonus) })
  const worked = Math.max(1, hpOfOrganization[a.organization] + hpOfSize[a.size] + a.hpExtras.reduce((n, x) => n + hpOfExtra[x], 0) + a.hpBonus)
  return { worked, value: a.hp ?? worked, parts }
}

const armorWords: { en: string; de: string }[] = [
  { en: '', de: '' },
  { en: 'hide', de: 'Haut' },
  { en: 'mail', de: 'Kettenhemd' },
  { en: 'plates', de: 'Panzer' },
  { en: 'resilience', de: 'Widerstandskraft' },
]
const extraWords = {
  tiny: { en: 'size', de: 'Größe' },
  shield: { en: 'shield', de: 'Schild' },
  skilled: { en: 'skill', de: 'Geschick' },
  noVitals: { en: 'lacks vitals', de: 'keine lebenswichtigen Organe' },
}

/** Armor (Book I p. 397): what protects it, then what else applies; with the sources to print. */
export function armorOf(a: MonsterAnswers): { worked: number; value: number; parts: Part[]; source: LocalizedText } {
  const parts: Part[] = [{ key: `armor.${a.armorBase}`, amount: String(a.armorBase) }]
  const words: { en: string; de: string }[] = a.armorBase ? [armorWords[a.armorBase]] : []
  let worked = a.armorBase
  const add = (key: string, word: { en: string; de: string }) => {
    parts.push({ key, amount: '+1' })
    words.push(word)
    worked++
  }
  if (a.size === 'tiny') add('armor.tiny', extraWords.tiny)
  if (a.armorExtras.includes('shield')) add('armor.shield', extraWords.shield)
  if (a.armorExtras.includes('skilled')) add('armor.skilled', extraWords.skilled)
  if (a.hpExtras.includes('noVitals')) add('armor.noVitals', extraWords.noVitals)
  if (a.armorBonus) {
    parts.push({ key: 'type', amount: signed(a.armorBonus) })
    worked += a.armorBonus
  }
  const source = words.length ? { en: words.map((w) => w.en).join(', '), de: words.map((w) => w.de).join(', ') } : { en: '' }
  return { worked, value: a.armor ?? worked, parts, source }
}

const dice = ['d4', 'd6', 'd8', 'd10', 'd12']
const dieOfOrganization: Record<Organization, number> = { horde: 1, group: 2, solitary: 3 }
const bonusOfSize: Record<Size, number> = { tiny: -2, small: 0, human: 0, large: 1, huge: 3 }

/** The range tags one step closer (tiny and small: "reduce range"). */
export function reduceRange(picked: Range[]): Range[] {
  return [...new Set(picked.map((r) => ranges[Math.max(0, ranges.indexOf(r) - 1)]))]
}
/** One more range tag (large and huge: "add a range"): the next one out, or in when already far. */
export function addRange(picked: Range[]): Range[] {
  if (!picked.length) return picked
  const furthest = Math.max(...picked.map((r) => ranges.indexOf(r)))
  if (furthest < ranges.length - 1) return [...picked, ranges[furthest + 1]]
  const closest = Math.min(...picked.map((r) => ranges.indexOf(r)))
  return closest > 0 ? [ranges[closest - 1], ...picked] : picked
}

/**
 * What the size suggests for an attack's range (tiny and small: "reduce range", large and huge: "add a
 * range"); undefined when it suggests nothing different. Shown as a hint with a tap to apply.
 */
export function suggestedRange(a: MonsterAnswers, attack: AttackAnswers): Range[] | undefined {
  if (attack.rangeFor === a.size) return undefined
  const picked = ranges.filter((r) => attack.ranges.includes(r))
  const suggested = a.size === 'tiny' || a.size === 'small' ? reduceRange(picked) : a.size === 'large' || a.size === 'huge' ? addRange(picked) : picked
  const sorted = ranges.filter((r) => suggested.includes(r))
  return sorted.join() === picked.join() ? undefined : sorted
}

/** Damage (Book I p. 398–399): the die from how it fights, then the attack's nature, size and what else applies. */
export function damageOf(a: MonsterAnswers, attack: AttackAnswers): { worked: DamageRoll; value: DamageRoll; parts: Part[] } {
  const parts: Part[] = [{ key: `org.${a.organization}`, amount: dice[dieOfOrganization[a.organization]] }]
  let die = dieOfOrganization[a.organization]
  let bonus = 0
  let piercing = 0
  const tags: string[] = []
  let advantage = false
  let disadvantage = false
  const has = (n: AttackNature) => attack.nature.includes(n)
  const extra = (x: AttackExtra) => attack.extras.includes(x)

  // The range stays as picked; the size only suggests a change (decided 2026-12-07, the user).
  const range = ranges.filter((r) => attack.ranges.includes(r))
  if (bonusOfSize[a.size]) bonus += bonusOfSize[a.size]
  if (a.size !== 'human') parts.push({ key: `damage.size.${a.size}`, amount: bonusOfSize[a.size] ? signed(bonusOfSize[a.size]) : '' })
  tags.push(...range)
  if (has('area')) tags.push('area')
  if (has('weak')) {
    die--
    parts.push({ key: 'damage.weak', amount: '-1' })
  }
  if (has('vicious')) {
    bonus += 2
    parts.push({ key: 'damage.vicious', amount: '+2' })
  }
  if (has('relentless')) {
    advantage = true
    parts.push({ key: 'damage.relentless', amount: '' })
  }
  if (has('grabby')) tags.push('grabby')
  if (has('slice') || has('tear')) {
    piercing = has('tear') ? 3 : 1
    tags.push('messy')
    parts.push({ key: has('tear') ? 'damage.tear' : 'damage.slice', amount: `${piercing}` })
  }
  if (has('ignores')) tags.push('ignores armor')
  if (has('crude')) tags.push('crude')
  if (extra('strong')) {
    bonus += 2
    tags.push('forceful')
    parts.push({ key: 'damage.strong', amount: '+2' })
  }
  if (extra('deft')) {
    piercing += 1
    parts.push({ key: 'damage.deft', amount: '+1' })
  }
  if (extra('notPhysical')) {
    die--
    parts.push({ key: 'damage.notPhysical', amount: '-1' })
  }
  if (extra('ancient')) {
    die++
    parts.push({ key: 'damage.ancient', amount: '+1' })
  }
  if (extra('abhors')) {
    disadvantage = true
    parts.push({ key: 'damage.abhors', amount: '' })
  }
  const worked: DamageRoll = { dice: dice[Math.max(0, Math.min(dice.length - 1, die))], tags: [...new Set(tags)] }
  if (bonus) worked.bonus = bonus
  if (piercing) worked.piercing = piercing
  // Advantage and disadvantage together cancel out.
  if (advantage !== disadvantage) worked.advantage = advantage ? 'advantage' : 'disadvantage'
  if (attack.name.en.trim()) worked.label = attack.name
  const value = attack.edited ? { ...attack.edited, ...(worked.label ? { label: worked.label } : {}) } : worked
  return { worked, value, parts }
}

// --- Types and picks -------------------------------------------------------------------------------

const unique = <T>(list: T[]) => [...new Set(list)]
const sameText = (a: LocalizedText, b: LocalizedText) => a.en === b.en

/** Fills in what a type or a pick says: tags, numbers, its text as instinct, quality or move. */
function applyEffect(a: MonsterAnswers, effect: MakingEffect | undefined, on: boolean): MonsterAnswers {
  if (!effect) return a
  const next = { ...a }
  const toggle = <T>(list: T[], items: T[] | undefined) => (items ? (on ? unique([...list, ...items]) : list.filter((x) => !items.includes(x))) : list)
  if (on && effect.organization) next.organization = effect.organization
  if (on && effect.size) next.size = effect.size
  next.nature = toggle(next.nature, effect.nature)
  if (on && effect.notNature) next.nature = next.nature.filter((n) => !effect.notNature!.includes(n))
  next.notable = toggle(next.notable, effect.notable)
  next.hpExtras = toggle(next.hpExtras, effect.hpExtras)
  if (effect.hp) next.hpBonus = Math.max(0, next.hpBonus + (on ? effect.hp : -effect.hp))
  if (on && effect.armorBase !== undefined) next.armorBase = Math.max(next.armorBase, effect.armorBase)
  if (effect.armor) next.armorBonus += on ? effect.armor : -effect.armor
  if (effect.armorNote) next.armorNote = on ? effect.armorNote : sameText(next.armorNote, effect.armorNote) ? empty : next.armorNote
  if (effect.attackNature) next.attacks = next.attacks.map((attack, i) => (i === 0 ? { ...attack, nature: toggle(attack.nature, effect.attackNature) } : attack))
  return next
}

/**
 * A type taken away: its picks are taken back, then its base (what it added and you haven't changed
 * since: tags, HP, armor, the note, its quality and instinct, the first attack's additions).
 */
function dropType(a: MonsterAnswers, type: MonsterType): MonsterAnswers {
  let next = a
  for (const table of type.tables) {
    for (const id of next.picks[table.id] ?? []) {
      const option = table.options.find((o) => o.id === id)
      if (option) next = togglePick(next, table.id, option, false)
    }
  }
  const base = type.base
  next = applyEffect({ ...next, picks: {} }, base, false)
  const fresh = newAnswers()
  if (base.organization && next.organization === base.organization) next.organization = fresh.organization
  if (base.size && next.size === base.size) next.size = fresh.size
  if (base.armorBase !== undefined && next.armorBase === base.armorBase) next.armorBase = fresh.armorBase
  if (base.quality) next.qualities = next.qualities.filter((q) => !sameText(q, base.quality!))
  if (base.instinct && sameText(next.instinct, base.instinct)) next.instinct = empty
  if (base.attack && next.attacks[0]) {
    const [first, ...rest] = next.attacks
    const { name, ranges: baseRanges, nature, extras } = base.attack
    next = {
      ...next,
      attacks: [{
        ...first,
        ...(name && sameText(first.name, name) ? { name: { en: '' } } : {}),
        ...(baseRanges && first.ranges.join() === baseRanges.join() ? { ranges: newAttack().ranges, rangeFor: undefined } : {}),
        nature: first.nature.filter((n) => !nature?.includes(n)),
        extras: first.extras.filter((x) => !extras?.includes(x)),
      }, ...rest],
    }
  }
  return { ...next, typeId: undefined }
}

/**
 * A type chosen: the old type's base and picks are taken away (what you haven't changed), then the
 * new base fills in (tags, numbers, a quality, an instinct, the first attack).
 */
export function chooseType(a: MonsterAnswers, type: MonsterType | undefined, old?: MonsterType): MonsterAnswers {
  if (old && old.id !== type?.id) a = dropType(a, old)
  if (!type) return { ...a, typeId: undefined, picks: {} }
  if (old?.id === type.id) return a
  let next: MonsterAnswers = { ...applyEffect(a, type.base, true), typeId: type.id, picks: {} }
  const { quality, instinct, attack } = type.base
  if (quality && !next.qualities.some((q) => sameText(q, quality))) next.qualities = [...next.qualities, quality]
  if (instinct && !next.instinct.en.trim()) next.instinct = instinct
  if (attack) {
    const first = next.attacks[0] ?? newAttack()
    next = { ...next, attacks: [{ ...first, ...(attack.name && !first.name.en.trim() ? { name: attack.name } : {}), ranges: attack.ranges ?? first.ranges, ...(attack.ranges && type.base.size ? { rangeFor: type.base.size } : {}), nature: unique([...first.nature, ...(attack.nature ?? [])]), extras: unique([...first.extras, ...(attack.extras ?? [])]) }, ...next.attacks.slice(1)] }
  }
  return next
}

/** An option picked or taken back: its effect, and its text into the instinct, a quality or a move. */
export function togglePick(a: MonsterAnswers, tableId: string, option: MakingOption, on: boolean): MonsterAnswers {
  const now = a.picks[tableId] ?? []
  if (on === now.includes(option.id)) return a
  let next = applyEffect({ ...a, picks: { ...a.picks, [tableId]: on ? [...now, option.id] : now.filter((id) => id !== option.id) } }, option.effect, on)
  const instinct = option.as === 'instinct' ? option.text : option.instinct
  if (instinct) next.instinct = on ? instinct : sameText(next.instinct, instinct) ? empty : next.instinct
  if (option.as === 'quality') next.qualities = on ? [...next.qualities, option.text] : next.qualities.filter((q) => !sameText(q, option.text))
  if (option.as === 'move') next.moves = on ? [...next.moves, option.text] : next.moves.filter((m) => !sameText(m, option.text))
  return next
}

// --- The entry, in the book's format ---------------------------------------------------------------

const tagDe: Record<string, string> = {
  horde: 'Horde', group: 'Gruppe', solitary: 'einzeln', tiny: 'winzig', small: 'klein', large: 'groß', huge: 'riesig',
  spirit: 'Geist', fae: 'Fae', construct: 'Konstrukt', corrupted: 'verderbt', primordial: 'urzeitlich', undead: 'untot',
  hoarder: 'hortend', cautious: 'vorsichtig', cunning: 'gerissen', devious: 'hinterlistig', terrifying: 'furchterregend',
  stealthy: 'verstohlen', magical: 'magisch', organized: 'organisiert', amorphous: 'gestaltlos',
}

/** The creature's tags in order: how it fights, size, nature, notable for, own ones. */
export function tagsOf(a: MonsterAnswers): string[] {
  const own = a.ownTags.split(',').map((t) => t.trim()).filter(Boolean)
  return unique([a.organization, ...(a.size === 'human' ? [] : [a.size]), ...a.nature, ...a.notable, ...own])
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const italics = (tags: string[], de: boolean) => tags.map((tag, i) => `<i>${i === 0 ? cap(de ? (tagDe[tag] ?? tag) : tag) : de ? (tagDe[tag] ?? tag) : tag}</i>`).join(', ')
const textIn = (text: LocalizedText, de: boolean) => (de ? (text.de ?? text.en) : text.en)
const both = (make: (de: boolean) => string): LocalizedText => {
  const en = make(false)
  const de = make(true)
  return de === en ? { en } : { en, de }
}

/** "d6+3 w/disadvantage (close, reach, forceful)": an attack as the book prints it. */
export function damageText(roll: DamageRoll, de: boolean): string {
  const tag = (t: string) => (t === 'ignores armor' ? (de ? 'ignoriert Rüstung' : t) : `<i>${de ? germanTag(t) : t}</i>`)
  const tags = [...roll.tags.map(tag), ...(roll.piercing ? [de ? `${roll.piercing} durchdringend` : `${roll.piercing} piercing`] : [])]
  const bonus = roll.bonus ? (roll.bonus > 0 ? `+${roll.bonus}` : `${roll.bonus}`) : ''
  const advantage = roll.advantage ? (de ? (roll.advantage === 'advantage' ? ' mit Vorteil' : ' mit Nachteil') : ` w/${roll.advantage}`) : ''
  const label = roll.label ? `${textIn(roll.label, de).trim()} ` : ''
  return `${label}${roll.dice}${bonus}${advantage}${tags.length ? ` (${tags.join(', ')})` : ''}`
}

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'move'
const paragraph = (id: string, text: LocalizedText): TextBlock => ({ id, type: 'text', style: 'paragraph', text })
const labelled = (label: LocalizedText, text: LocalizedText | string): LocalizedText => {
  const value = typeof text === 'string' ? { en: text } : text
  return both((de) => `<b>${textIn(label, de)}</b> ${textIn(value, de)}`)
}
const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean)

/** What picks went into it, for the concept line ("Fae: guarding; large; …"). */
export type PickSummary = { type: LocalizedText; picks: LocalizedText[] }

/**
 * The monster as a library entry (kind monster, source custom), written in the book's format: tags,
 * HP and armor with sources, damage, special qualities, instinct, moves, description, the optional
 * elements, and the concept. Keeps `id` when editing.
 */
export function buildMonster(a: MonsterAnswers, id: string | undefined, picked?: PickSummary): Entry & { making: MonsterAnswers } {
  const tags = tagsOf(a)
  const hp = hpOf(a).value
  const armor = armorOf(a)
  const attacks = a.attacks.map((attack) => damageOf(a, attack).value)
  const stats: StatsBlock = { id: 'stats', type: 'stats', baseHp: hp, armor: armor.value, damage: attacks, ...(attacks[0] ? { damageDie: attacks[0].dice } : {}) }
  const blocks: Entry['blocks'] = []
  if (tags.length) blocks.push(paragraph('tags', both((de) => italics(tags, de))))
  blocks.push(stats)
  const note = (de: boolean) => (a.armorNote.en.trim() ? `, ${textIn(a.armorNote, de)}` : '')
  const source = (de: boolean) => (textIn(armor.source, de) ? ` (${textIn(armor.source, de)})` : '')
  blocks.push(paragraph('hp-armor', both((de) => `<b>HP</b> ${hp}; <b>${de ? 'Rüstung' : 'Armor'}</b> ${armor.value}${source(de)}${note(de)}`)))
  if (attacks.length) blocks.push(paragraph('damage', both((de) => `<b>${de ? 'Schaden' : 'Damage'}</b> ${attacks.map((r) => damageText(r, de)).join(de ? ' oder ' : ' or ')}`)))
  const qualities = a.qualities.filter((q) => q.en.trim())
  if (qualities.length) blocks.push(paragraph('special-qualities', both((de) => `<b>${de ? 'Besondere Eigenschaften' : 'Special qualities'}</b> ${qualities.map((q) => textIn(q, de)).join('; ')}`)))
  if (a.instinct.en.trim()) blocks.push(paragraph('instinct', labelled({ en: 'Instinct', de: 'Instinkt' }, a.instinct)))
  const used = new Set<string>()
  for (const move of a.moves.filter((m) => m.en.trim())) {
    let moveId = `move/${slug(move.en)}`
    for (let n = 2; used.has(moveId); n++) moveId = `move/${slug(move.en)}-${n}`
    used.add(moveId)
    blocks.push({ id: moveId, type: 'text', style: 'bullet', text: move })
  }
  lines(a.description).forEach((line, i) => blocks.push(paragraph(i ? `description-${i + 1}` : 'description', { en: line })))
  if (a.interesting.trim()) blocks.push(paragraph('something-interesting', labelled({ en: 'Something interesting:', de: 'Etwas Interessantes:' }, a.interesting.trim())))
  if (a.useful.trim()) blocks.push(paragraph('something-useful', labelled({ en: 'Something useful:', de: 'Etwas Nützliches:' }, a.useful.trim())))
  lines(a.lore).forEach((line, i) => blocks.push(paragraph(i ? `lore-${i + 1}` : 'lore', { en: line })))
  if (picked && picked.picks.length) blocks.push(paragraph('concept-picks', both((de) => `<b>${textIn(picked.type, de)}:</b> ${picked.picks.map((p) => textIn(p, de)).join('; ')}`)))
  if (a.concept.trim()) blocks.push(paragraph('concept', labelled({ en: 'Concept:', de: 'Konzept:' }, a.concept.trim())))
  const name = a.name.trim() || 'Monster'
  return { id: id ?? customId('monster'), kind: 'monster', source: { type: 'custom' }, name: { en: name }, tags: ['monster', ...tags], blocks, links: [], making: a }
}
