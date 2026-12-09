// Monsters with pick-or-roll tables (decided 2026-12-06, the user, GM_SCREEN.md 4a): seven of Book II's
// monsters are made by picking or rolling options (the Bhoka's instinct and a special trait, the
// Servants of Daagon's number and size, …). Each table here points at the book entry's own lines by
// block id (so the text, English and German, comes from the book data) and says what an option does to
// the numbers: +4 HP, +2 damage, armor 3, an extra attack, a move. Checked against Book II.
import type { DamageRoll, Entry, LocalizedText } from './model'

export type OptionEffect = {
  hp?: number
  /** HP set to this (the Servants of Daagon's number appearing). */
  setHp?: number
  armor?: number
  setArmor?: number
  /** Added to every attack's damage. */
  damage?: number
  /** Every attack rolls this die (number appearing), or one size smaller (-1). */
  setDie?: string
  dieStep?: number
  /** Tags added to every attack. */
  tags?: string[]
  /** Every attack's piercing set to this. */
  piercing?: number
  advantage?: boolean
  /** An extra attack: read from the option's text, or given. */
  attack?: true | Omit<DamageRoll, 'label'>
}

export type MonsterOption = {
  id: string
  /** The roll that gives it: "3", "4-9". */
  roll: string
  /** The book entry's line(s) with its text (a line the source broke in two is two ids). */
  blocks: string[]
  /** Where its text goes on the card: the instinct, a move, or (the default) a trait. */
  as?: 'instinct' | 'move'
  /** Lines that come with it as moves (the Bhoka's instinct brings two). */
  moves?: string[]
  effect?: OptionEffect
  /** "Roll again twice": not picked itself; rolling it rolls twice more. */
  rollTwice?: true
  /** Its own text instead of the lines' (a nested table's option, read out of its row: 9.5). */
  text?: LocalizedText
}

export type MonsterTable = {
  id: string
  /** The book line that heads the table ("1d6 instinct/moves"). */
  heading: string
  die: number
  /** How many can be picked (the most). */
  pick: number
  options: MonsterOption[]
  /** 🎲 adds the rolled option to the picks instead of replacing them (a place's tables, 9.5). */
  adds?: true
  /** A table printed inside a row: that row's option id; drawn under it (9.5). */
  under?: string
  /** Its own heading text instead of the heading line's. */
  headingText?: LocalizedText
}

const opt = (id: string, roll: string, blocks: string | string[], rest: Partial<MonsterOption> = {}): MonsterOption => ({ id, roll, blocks: typeof blocks === 'string' ? [blocks] : blocks, ...rest })

export const monsterTables: Record<string, MonsterTable[]> = {
  // Book II p. 56.
  'monster/servants-of-daagon': [
    { id: 'number', heading: 'text-3', die: 12, pick: 1, options: [
      opt('many', '1-3', ['text-4', 'text-5'], { effect: { setHp: 3, setDie: 'd6' } }),
      opt('few', '4-9', ['text-6', 'text-7'], { effect: { setHp: 6, setDie: 'd8' } }),
      opt('one', '10-12', 'text-8', { effect: { setHp: 12, setDie: 'd10' } }),
    ] },
    { id: 'size', heading: 'text-9', die: 12, pick: 1, options: [
      opt('child', '1-3', 'text-10', { effect: { dieStep: -1, tags: ['hand'] } }),
      opt('person', '4-9', 'text-11', { effect: { tags: ['close'] } }),
      opt('horse', '10-12', 'text-12', { effect: { hp: 4, damage: 2, tags: ['close', 'reach'] } }),
    ] },
    { id: 'traits', heading: 'text-13', die: 12, pick: 4, options: [
      opt('craven', '1-2', 'text-14'),
      opt('ravenous', '3-4', 'text-15'),
      opt('cunning', '5', 'text-16'),
      opt('fierce', '6', 'text-17', { effect: { hp: 2, advantage: true } }),
      opt('hide', '7', 'text-18', { effect: { setArmor: 2 } }),
      opt('powerful', '8', 'text-19', { effect: { damage: 2, tags: ['forceful'] } }),
      opt('claws', '9', 'text-20', { effect: { tags: ['messy'], piercing: 1 } }),
      opt('stealthy', '10', 'text-21'),
      opt('tentacles', '11', 'text-22', { effect: { tags: ['reach', 'grabby'] } }),
      opt('projectiles', '12', 'text-23', { effect: { tags: ['near'] } }),
    ] },
    { id: 'moves', heading: 'text-24', die: 12, pick: 4, options: [
      opt('wriggle', '1-2', 'text-25', { as: 'move' }),
      opt('smother', '3-4', 'text-26', { as: 'move' }),
      opt('mesmerize', '5-6', 'text-27', { as: 'move' }),
      opt('heal', '7-8', 'text-28', { as: 'move' }),
      opt('dissolve', '9-10', 'text-29', { as: 'move' }),
      opt('paralyze', '11-12', 'text-30', { as: 'move' }),
    ] },
  ],
  // Book II p. 170.
  'monster/draventao': [
    { id: 'strength', heading: 'text-9', die: 6, pick: 1, options: [
      opt('bite', '1', 'text-10', { effect: { piercing: 3 } }),
      opt('size', '2', 'text-11', { effect: { hp: 4, damage: 2 } }),
      opt('glance', '3', 'text-12', { as: 'move' }),
      opt('poison', '4', 'text-13'),
      opt('blood', '5', 'text-14', { effect: { attack: true } }),
      opt('stinger', '6', 'text-15', { effect: { attack: true } }),
    ] },
    { id: 'augmentation', heading: 'text-16', die: 6, pick: 2, options: [
      opt('wings', '1', ['text-17', 'text-18']),
      opt('claw', '2', 'text-19', { effect: { attack: true } }),
      opt('plates', '3', 'text-20', { effect: { setArmor: 5 } }),
      opt('spikes', '4', 'text-21', { effect: { attack: true } }),
      // Its +2 damage is to its breath (a move), so it stays a trait.
      opt('bellows', '5', 'text-22'),
      opt('twice', '6', 'text-23', { rollTwice: true }),
    ] },
    { id: 'remembers', heading: 'text-24', die: 6, pick: 1, options: [
      opt('word', '1', 'text-25', { as: 'move' }),
      opt('friend', '2', 'text-26'),
      opt('child', '3', 'text-27'),
      opt('lover', '4', 'text-28'),
      opt('name', '5', 'text-29'),
      opt('lullaby', '6', 'text-30'),
    ] },
  ],
  // Book II p. 302.
  'monster/base-archon': [
    { id: 'purpose', heading: 'text', die: 12, pick: 1, options: [
      opt('destroy', '1', 'text-2', { as: 'instinct' }),
      opt('judge', '2', 'text-3', { as: 'instinct' }),
      opt('capture', '3-4', 'text-4', { as: 'instinct' }),
      opt('warn', '5-6', 'text-5', { as: 'instinct' }),
      opt('watch', '7-12', 'text-6', { as: 'instinct' }),
    ] },
    { id: 'manifestation', heading: 'text-7', die: 12, pick: 1, options: [
      opt('energy', '1-2', 'text-8'),
      opt('construct', '3-4', 'text-9', { effect: { setArmor: 6 } }),
      opt('vapor', '5-6', 'text-10'),
      opt('ripple', '7-8', 'text-11'),
      opt('someone', '9-10', 'text-12'),
      opt('impossible', '11-12', 'text-13'),
    ] },
    { id: 'powers', heading: 'text-14', die: 12, pick: 3, options: [
      opt('smite', '1', 'text-15', { as: 'move' }),
      opt('environment', '2', 'text-16', { as: 'move' }),
      opt('teleport', '3', 'text-17', { as: 'move' }),
      opt('truth', '4', 'text-18', { as: 'move' }),
      opt('stun', '5', 'text-19', { as: 'move' }),
      opt('mark', '6', 'text-20', { as: 'move' }),
      opt('compel', '7', 'text-21', { as: 'move' }),
      opt('foresee', '8', 'text-22', { as: 'move' }),
      opt('weapons', '9', 'text-23', { as: 'move' }),
      opt('dispel', '10', 'text-24', { as: 'move' }),
      opt('quell', '11', 'text-25', { as: 'move' }),
      opt('special', '12', 'text-26', { as: 'move' }),
    ] },
  ],
  // Book II p. 328. The two spirit bodies change the numbers only while the adept is a spirit: moves, not effects.
  'monster/adept': [
    { id: 'instinct', heading: 'text-7', die: 12, pick: 1, options: [
      opt('atone', '1-2', 'text-8', { as: 'instinct' }),
      opt('avoid', '3-4', 'text-9', { as: 'instinct' }),
      opt('drive', '5-6', 'text-10', { as: 'instinct' }),
      opt('prove', '7-8', 'text-11', { as: 'instinct' }),
      opt('tame', '9-10', 'text-12', { as: 'instinct' }),
      opt('test', '11-12', 'text-13', { as: 'instinct' }),
    ] },
    { id: 'moves', heading: 'text-14', die: 12, pick: 4, options: [
      opt('ice', '1', 'text-15', { as: 'move' }),
      opt('snow', '2', 'text-16', { as: 'move' }),
      opt('calm', '3', 'text-17', { as: 'move' }),
      opt('conjure', '4', 'text-18', { as: 'move' }),
      opt('thoughtforms', '5', 'text-19', { as: 'move' }),
      opt('tulpa', '6', ['text-20', 'text-21'], { as: 'move' }),
      opt('dismiss', '7', 'text-22', { as: 'move' }),
      opt('force', '8', ['text-23', 'text-24'], { as: 'move' }),
      opt('compulsion', '9', 'text-25', { as: 'move' }),
      opt('time', '10', 'text-26', { as: 'move' }),
      opt('emotions', '11', 'text-27', { as: 'move' }),
      opt('absorb', '12', 'text-28', { as: 'move' }),
    ] },
  ],
  // Book II p. 348.
  'monster/patchwork-construct': [
    { id: 'task', heading: 'text-5', die: 6, pick: 1, options: [
      opt('patrol', '1', 'text-6'),
      opt('masonry', '2', 'text-7'),
      opt('plumbing', '3', 'text-8'),
      opt('sweeping', '4', 'text-9'),
      opt('hauling', '5', 'text-10'),
      opt('seeking', '6', 'text-11'),
    ] },
  ],
  // Book II p. 378: the sacred wood that can kill it.
  'monster/gouzadn': [
    { id: 'wood', heading: 'text-8', die: 6, pick: 1, options: [
      opt('redwood', '1', 'text-9'),
      opt('ash', '2', 'text-10'),
      opt('elder', '3', 'text-11'),
      opt('oak', '4', 'text-12'),
      opt('yew', '5', 'text-13'),
      opt('willow', '6', 'text-14'),
    ] },
  ],
  // Book II p. 490.
  'monster/bhoka': [
    { id: 'instinct', heading: 'text-4', die: 6, pick: 2, options: [
      opt('fear', '1', 'text-5', { as: 'instinct', moves: ['text-6', 'text-7'] }),
      opt('steal', '2', 'text-8', { as: 'instinct', moves: ['text-9', 'text-10'] }),
      opt('hunger', '3', 'text-11', { as: 'instinct', moves: ['text-12', 'text-13'] }),
      opt('lash', '4', 'text-14', { as: 'instinct', moves: ['text-15', 'text-16'] }),
      opt('lazy', '5', 'text-17', { as: 'instinct', moves: ['text-18', 'text-19'] }),
      opt('twice', '6', 'text-20', { rollTwice: true }),
    ] },
    { id: 'trait', heading: 'text-22', die: 6, pick: 1, options: [
      opt('huge', '1', 'text-23', { effect: { hp: 4, damage: 2 } }),
      opt('arms', '2', 'text-24', { effect: { tags: ['area'] } }),
      opt('tongue', '3', ['text-25', 'text-26'], { effect: { attack: { dice: '1d8', bonus: 1, tags: ['reach', 'grabby'] } } }),
      opt('scales', '4', 'text-27', { effect: { setArmor: 3 } }),
      opt('wings', '5', 'text-28'),
      opt('regenerates', '6', 'text-29'),
    ] },
  ],
}

export const tablesOf = (entry: Entry | undefined): MonsterTable[] => (entry ? (monsterTables[entry.id] ?? []) : [])

/** The text of the entry's lines (joined when the source broke one in two), in both languages. */
export function linesText(entry: Entry, ids: string[]): LocalizedText {
  const blocks = ids.map((id) => entry.blocks.find((b) => b.id === id)).filter((b) => b && 'text' in b) as { text: LocalizedText }[]
  const en = blocks.map((b) => b.text.en).join(' ')
  const de = blocks.every((b) => b.text.de) ? blocks.map((b) => b.text.de).join(' ') : undefined
  return de ? { en, de } : { en }
}

/** Without the roll in front ("4-9 A few, …" → "A few, …") and a bullet ("• Bellow …"). */
export const withoutRoll = (text: LocalizedText): LocalizedText => {
  const strip = (s: string) => s.replace(/^\s*(?:•\s*)?(?:\d+(?:-\d+)?\s+)?/, '')
  return text.de ? { en: strip(text.en), de: strip(text.de) } : { en: strip(text.en) }
}

/** An option's text as shown (without its roll). */
export const optionText = (entry: Entry, option: MonsterOption): LocalizedText => option.text ?? withoutRoll(linesText(entry, option.blocks))
export const tableHeading = (entry: Entry, table: MonsterTable): LocalizedText => table.headingText ?? linesText(entry, [table.heading])

/** Whether a roll ("4-9") covers the number rolled. */
export function covers(roll: string, n: number): boolean {
  const [low, high] = roll.split('-').map(Number)
  return n >= low && n <= (high ?? low)
}

/** Rolls a table: the options picked (a "roll twice" rolls two more, never the same option twice). */
export function rollTable(table: MonsterTable, random: () => number = Math.random): string[] {
  const picked: string[] = []
  const once = (depth: number) => {
    const n = 1 + Math.floor(random() * table.die)
    const option = table.options.find((o) => covers(o.roll, n))
    if (!option) return
    if (option.rollTwice) {
      if (depth < 3) {
        once(depth + 1)
        once(depth + 1)
      }
      return
    }
    if (!picked.includes(option.id)) picked.push(option.id)
  }
  once(0)
  // A table to pick several from (the Servants' traits: 1d4 of them) rolls 1…pick times.
  // (A place's table, which only takes picks one by one, rolls once: each 🎲 adds one row, 9.5.)
  if (table.pick > 1 && !table.adds && !table.options.some((o) => o.rollTwice)) {
    const times = 1 + Math.floor(random() * table.pick)
    for (let i = 1; i < times * 3 && picked.length < times; i++) once(0)
  }
  return picked.slice(0, table.pick)
}
