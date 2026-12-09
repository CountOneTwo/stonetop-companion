// What a character carries, the load it adds up to, and the weapons among it (GEAR.md 2; decided
// 2026-12-06: the load level follows from what is marked instead of being picked by hand).
// Counted: a picked option with ◇ load anywhere in the playbook or an insert (special possessions,
// weapons of war, a Seeker's arcanum, the Inventory's write-in lines), each ◇ marked on an Inventory
// item, and the Undefined ◇. An option under another counts when the player ticked it (see `walk`).
import type { Block, BlockValue, ChoiceOption, Entry, LocalizedText, TrackBlock } from './model'
import { blankTextReference, pickedOptions, timesTicked, trackValue, valueReference } from './sheet'
import { customItemOf, detailsOf, isGearLine, isSmallLine, lineReference, usesTrackOf } from './customItems'

export type Carried = {
  /** Unique within the list. */
  key: string
  name: LocalizedText
  /** What is written on a write-in line, if it is one. */
  written?: string
  load: number
  /** Tags and notes as printed. */
  details?: LocalizedText
  /** Has a range tag (hand, close, reach, near, far) or thrown, and isn't a light: something to fight with. */
  weapon: boolean
  /** A small item (fits in a pocket): no load. */
  small?: boolean
  /** Its uses, ammo or hours (○), to tick off where it is listed (decided 2026-12-06). */
  tracks?: { entryId: string; block: TrackBlock }[]
}

const weaponTag = /\b(hand|close|reach|near|far|thrown)\b/i
/** Lights have range tags too ("Torch (lasts ~1 hour; reach, area)"): they are not weapons. */
const lightTag = /\b(area|lasts|hours)\b/i
/** A range tag (or thrown) inside the brackets of its tags: "Sword, iron (close, +1 damage)". */
export function isWeapon(...texts: (string | undefined)[]): boolean {
  const plain = texts.filter(Boolean).join(' ').replace(/<[^>]+>/g, '')
  return [...plain.matchAll(/\(([^)]*)\)/g)].some((m) => weaponTag.test(m[1]) && !lightTag.test(m[1]))
}

/** The range tags, closest to furthest (Book I p. 21: hand < close < reach < near < far). */
export const ranges = ['hand', 'close', 'reach', 'near', 'far'] as const
export type Range = (typeof ranges)[number]

/** The range tags inside a thing's brackets, in order: "(close, thrown, x piercing)" → ["close"]. */
export function rangesOf(...texts: (string | undefined)[]): Range[] {
  const plain = texts.filter(Boolean).join(' ').replace(/<[^>]+>/g, '')
  const inBrackets = [...plain.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]).join(' ')
  return ranges.filter((range) => new RegExp(`\\b${range}\\b`, 'i').test(inBrackets))
}

/** Tags without the ○ printed in them, for things whose ○ are drawn as a row to tick: "(4+Prosperity uses)". */
export function withoutCircles(text: LocalizedText): LocalizedText {
  const strip = (line: string) => line.replace(/○+\s?/g, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/,\s*,/g, ',')
  return { en: strip(text.en), ...(text.de ? { de: strip(text.de) } : {}) }
}

function optionDetails(option: ChoiceOption): LocalizedText | undefined {
  const first = option.details?.[0]
  return first?.type === 'text' ? first.text : undefined
}

function tracksOf(entryId: string, blocks: Block[] | undefined): Pick<Carried, 'tracks'> {
  const tracks = (blocks ?? []).filter((b): b is TrackBlock => b.type === 'track').map((block) => ({ entryId, block }))
  return tracks.length ? { tracks } : {}
}

/**
 * `ticked`: the options above are picked. Under an option that isn't, only what the player ticked
 * counts (a sword ticked under Weapons of war without ticking Weapons of war), not what the book
 * prints ticked there.
 */
function walk(entry: Entry, blocks: Block[], values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined, out: Carried[], ticked = true): void {
  for (const block of blocks) {
    if (block.type === 'choice') {
      // The Crew's gear is theirs, not the character's (decided 2026-12-06): see `followersCarry`.
      if (block.followersOwn) continue
      const reference = valueReference(entry.id, block.id)
      if (!ticked && values[reference] === undefined) continue
      const picked = pickedOptions(values[reference], block)
      for (const option of block.options) {
        if (!picked.includes(option.id)) {
          if (option.details) walk(entry, option.details, values, entryOf, out, false)
          continue
        }
        // A gear line written on with the item editor counts like a book item (GEAR.md 3a): its tags make
        // it a weapon, its ○ are ticked under it; a playbook's own possession takes the load given there.
        const custom = isGearLine(block, option) ? customItemOf(values, lineReference(reference, option.id)) : undefined
        if (custom) {
          const details = detailsOf(custom)
          const track = usesTrackOf(custom, block.id, option.id)
          out.push({
            key: `${reference}/${option.id}`,
            name: option.label,
            written: custom.name,
            load: isSmallLine(block) ? 0 : (option.load ?? custom.load ?? 0),
            details,
            weapon: isWeapon(details?.en),
            ...(isSmallLine(block) ? { small: true } : {}),
            ...(track ? { tracks: [{ entryId: entry.id, block: track }] } : {}),
          })
        } else if (option.load) {
          const writeIn = option.blank && option.label.en.trim() === '___'
          const written = option.blank ? values[blankTextReference(reference, option.id)] : undefined
          const details = optionDetails(option)
          out.push({
            key: `${reference}/${option.id}`,
            name: option.label,
            written: typeof written === 'string' && written.trim() ? written : writeIn ? '' : undefined,
            load: option.load,
            details,
            weapon: isWeapon(option.label.en, details?.en),
            ...tracksOf(entry.id, option.details),
          })
        } else if (tracksOf(entry.id, option.details).tracks) {
          // A possession without load but with uses to tick (Hidden stash, Books & scrolls; 9.1, OQ 92 c).
          out.push({ key: `${reference}/${option.id}`, name: option.label, load: 0, details: optionDetails(option), weapon: false, ...tracksOf(entry.id, option.details) })
        }
        if (option.details) walk(entry, option.details, values, entryOf, out, ticked)
      }
    }
    if (!ticked) continue
    if (block.type === 'track' && block.id === 'undefined') {
      const marked = trackValue(values[valueReference(entry.id, block.id)], block)
      if (marked > 0) out.push({ key: `${entry.id}#undefined`, name: block.label, load: marked, weapon: false })
    }
    if (block.type === 'entry-list') {
      for (const id of block.entryIds) {
        const item = entryOf(id)
        const box = item?.blocks.find((b) => b.type === 'item')
        if (!item || box?.type !== 'item') continue
        const marked = timesTicked(values[valueReference(item.id, box.id)])
        if (marked > 0) {
          out.push({ key: item.id, name: item.name, load: box.small ? 0 : Math.min(marked, box.load), details: box.details, weapon: isWeapon(item.name.en, box.details?.en), small: box.small, ...tracksOf(item.id, item.blocks) })
        }
      }
    }
  }
}

/** Everything the character carries, from these entries (playbook, inserts, Inventory), in book order. */
export function carriedThings(entries: Entry[], values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined): Carried[] {
  const out: Carried[] = []
  for (const entry of entries) walk(entry, entry.blocks, values, entryOf, out)
  return out
}

/** What a follower sheet's followers carry themselves (the Crew's inventory), with its own load. */
export function followersCarry(entry: Entry, values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined): Carried[] {
  const own = entry.blocks.filter((b) => b.type === 'choice' && b.followersOwn).map((b) => ({ ...b, followersOwn: false }) as Block)
  const out: Carried[] = []
  walk(entry, own, values, entryOf, out)
  return out
}

/** Where the Inventory's Prosperity row is stored (-1 gear is crude … +3 x=3 piercing). */
export const prosperityReference = 'insert/inventory#prosperity'

/** The Inventory's Prosperity option for a number (-1 to +3, clamped): "minus-1", "plus-2". */
export function prosperityOptionId(value: number): string {
  const n = Math.max(-1, Math.min(3, value))
  return n < 0 ? 'minus-1' : `plus-${n}`
}

/**
 * The values with the Inventory's Prosperity set from the campaign's steading (9.7, decided 2026-12-08,
 * OQ 97 b, 98 b): in a campaign it follows that device's copy of the steading, read-only.
 */
export function withSteadingProsperity(values: Record<string, BlockValue>, prosperity: number | undefined): Record<string, BlockValue> {
  return prosperity === undefined ? values : { ...values, [prosperityReference]: [prosperityOptionId(prosperity)] }
}

/** The Prosperity ticked on the Inventory, -1 to +3, or undefined if none is (decided 2026-12-06). */
export function prosperityOf(values: Record<string, BlockValue>): number | undefined {
  const picked = values[prosperityReference]
  const id = Array.isArray(picked) ? picked[0] : undefined
  const m = typeof id === 'string' ? /^(minus|plus)-(\d)$/.exec(id) : null
  if (!m) return undefined
  return m[1] === 'minus' ? -Number(m[2]) : Number(m[2])
}

/**
 * The Prosperity put into a thing's tags: "x piercing" gets x (the Prosperity, at least 0; "+2 x=2
 * piercing"), and "4+Prosperity uses" says how many that is ("4+Prosperity = 6 uses").
 */
export function withPiercing(text: LocalizedText, prosperity: number | undefined): LocalizedText {
  if (prosperity === undefined) return text
  const x = String(Math.max(0, prosperity))
  const put = (line: string) =>
    line
      .replace(/<i>x<\/i>(?=\s)|\bx(?=\s+(piercing|durchdringend))/g, x)
      .replace(/(\d+)\s*\+\s*(Prosperity|Wohlstand)/g, (_, base: string, word: string) => `${base}+${word} = ${Math.max(0, Number(base) + prosperity)}`)
  return { en: put(text.en), ...(text.de ? { de: put(text.de) } : {}) }
}

/**
 * "4+Prosperity" in a sentence with its sum after it: "regain HP equal to 4+Prosperity (= 6)", "mark □
 * equal to 4+Prosperity (= 6)" (decided 2026-12-06, the user). Left alone where the sum is already
 * said ("4+Prosperity = 6 uses") or no Prosperity is ticked.
 */
export function withProsperitySums(line: string, prosperity: number | undefined): string {
  if (prosperity === undefined || !/Prosperity|Wohlstand/.test(line)) return line
  return line.replace(/(\d+)\s*\+\s*(Prosperity|Wohlstand)(?!\s*=)/g, (whole: string, base: string) => `${whole} (= ${Math.max(0, Number(base) + prosperity)})`)
}

/**
 * How many boxes a track has: for uses that follow the Prosperity, (base + Prosperity) × times; for
 * boxes that grow with the level (the Blessed's Stock), base + 1 per even level, up to those printed.
 */
export function trackMaximum(track: TrackBlock, values: Record<string, BlockValue>, level = 1): number | undefined {
  if (track.evenLevelUses) return Math.min(track.maximum ?? Infinity, track.evenLevelUses.base + Math.floor(level / 2))
  const prosperity = track.prosperityUses ? prosperityOf(values) : undefined
  if (!track.prosperityUses || prosperity === undefined) return track.maximum
  return Math.max(0, track.prosperityUses.base + prosperity) * (track.prosperityUses.times ?? 1)
}

/** Where the Inventory's Undefined ◇ and Undefined small items □ are stored. */
export const undefinedReference = { load: 'insert/inventory#undefined', small: 'insert/inventory#undefined-small' } as const

/**
 * The small items marked on the Inventory: items ticked, Other small items written in, Undefined □.
 * When you Outfit you mark 4+Prosperity of them (decided 2026-12-06: shown as "3 of 5 marked").
 */
export function smallItemsMarked(inventory: Entry, values: Record<string, BlockValue>, entryOf: (id: string) => Entry | undefined): number {
  // Written small lines are carried too; they're counted below with the lines picked.
  const items = carriedThings([inventory], values, entryOf).filter((c) => c.small && !c.key.includes('#other-small-items/')).length
  const other = inventory.blocks.find((b) => b.id === 'other-small-items')
  const lines = other?.type === 'choice' ? pickedOptions(values[valueReference(inventory.id, other.id)], other).length : 0
  const undefinedRow = inventory.blocks.find((b) => b.id === 'undefined-small')
  const left = undefinedRow?.type === 'track' ? trackValue(values[undefinedReference.small], { ...undefinedRow, maximum: trackMaximum(undefinedRow, values) }) : 0
  return items + lines + left
}

/**
 * Have What You Need (decided 2026-12-06): marking an item while Undefined marks are left offers to
 * take them from there. How many can be taken: what was just marked, up to what Undefined holds.
 */
export function takeableFromUndefined(before: number, after: number, undefinedLeft: number): number {
  return Math.max(0, Math.min(after - before, undefinedLeft))
}

export function totalLoad(carried: Carried[]): number {
  return carried.reduce((sum, thing) => sum + thing.load, 0)
}

/**
 * The load level a total comes to (Inventory insert, Book I p. 142): 0 light (up to 3 ◇), 1 normal
 * (4–6), 2 heavy (7–9), 3 more than the book allows.
 */
export function loadLevel(total: number): 0 | 1 | 2 | 3 {
  return loadLevelWithin(total, [3, 6, 9])
}

/** The load level with other limits, as a move gives them (the Ranger's Pack Horse: 4, 7, 10; moveEffects.ts `loadLimits`). */
export function loadLevelWithin(total: number, limits: [number, number, number]): 0 | 1 | 2 | 3 {
  if (total <= limits[0]) return 0
  if (total <= limits[1]) return 1
  if (total <= limits[2]) return 2
  return 3
}
