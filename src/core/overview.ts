// The GM's Players overview (step 6.1, INTERFACE.md B2, decided 2026-12-06, the user): one card per
// character in a campaign you run, with its key numbers side by side: HP, armor, XP, level, load,
// debilities, and the weapons it carries with their tags. HP and debilities can be changed right on
// the card (applying damage in a fight); everything else on the full sheet.
// Read from the character's values the same way its own sheet does.
import { arcanaCarried } from './arcana'
import { weaponsCarried, type Weapon } from './damage'
import { carriedThings, loadLevelWithin, prosperityOf, totalLoad } from './load'
import { armor, damageDie, holderOf, loadLimits, maxHp } from './moveEffects'
import type { Character, Entry, LocalizedText, StatsBlock, TrackBlock } from './model'
import { debilityReference, timesTicked, trackValue, valueReference, xpNeeded } from './sheet'

type EntryOf = (id: string) => Entry | undefined

export type Overview = {
  playbook?: Entry
  level: number
  hp?: { value: number; maximum?: number; reference: string }
  armor?: number
  xp?: { value: number; needed: number }
  load: { total: number; level: 0 | 1 | 2 | 3 }
  damageDie?: string
  debilities: { id: string; label: LocalizedText; reference: string; marked: boolean }[]
  weapons: Weapon[]
}

export function overviewOf(character: Character, entryOf: EntryOf, inventoryId = 'insert/inventory', prosperity?: number): Overview {
  const playbook = entryOf(character.playbookId)
  const values = character.values
  const track = (id: string) => playbook?.blocks.find((b): b is TrackBlock => b.type === 'track' && b.id === id)
  const read = (id: string) => {
    const block = track(id)
    return block && playbook ? trackValue(values[valueReference(playbook.id, block.id)], block) : undefined
  }
  const level = read('level') ?? 1
  // Max HP, armor, damage die and load limits with the moves that change them (moveEffects.ts).
  const holder = holderOf(character, entryOf)
  const printedHp = track('hp')
  const hpTrack = printedHp?.maximum !== undefined ? { ...printedHp, maximum: maxHp(printedHp.maximum, holder).value } : printedHp
  const hpStored = hpTrack && playbook ? trackValue(values[valueReference(playbook.id, hpTrack.id)], hpTrack) : undefined
  const hp = hpStored !== undefined && hpTrack?.maximum !== undefined ? Math.min(hpStored, hpTrack.maximum) : hpStored
  const xp = read('xp')
  const stats = playbook?.blocks.find((b): b is StatsBlock => b.type === 'stats')
  const statsReference = playbook && stats ? valueReference(playbook.id, stats.id) : ''
  const inserts = character.insertIds.map(entryOf).filter((e): e is Entry => !!e)
  const sheets = [playbook, ...inserts, entryOf(inventoryId)].filter((e): e is Entry => !!e)
  const carried = [...carriedThings(sheets, values, entryOf), ...arcanaCarried(character.inventory, entryOf)]
  const total = totalLoad(carried)
  return {
    ...(playbook ? { playbook } : {}),
    level,
    ...(playbook && hpTrack && hp !== undefined ? { hp: { value: hp, ...(hpTrack.maximum ? { maximum: hpTrack.maximum } : {}), reference: valueReference(playbook.id, hpTrack.id) } } : {}),
    ...(track('armor') ? { armor: armor(read('armor') ?? 0, holder).value } : {}),
    ...(xp !== undefined ? { xp: { value: xp, needed: xpNeeded(level) } } : {}),
    load: { total, level: loadLevelWithin(total, loadLimits(holder).limits) },
    ...(stats?.damageDie ? { damageDie: damageDie(stats.damageDie, holder).die } : {}),
    debilities: (stats?.debilities ?? []).map((d) => {
      const reference = debilityReference(statsReference, d.id)
      return { id: d.id, label: d.label, reference, marked: timesTicked(values[reference]) > 0 }
    }),
    // In a campaign, the steading's Prosperity (9.7); else the one ticked on the Inventory.
    weapons: weaponsCarried(carried, prosperity ?? prosperityOf(values)),
  }
}

/** HP after a − or +, kept between 0 and the maximum. */
export const hpAfter = (hp: { value: number; maximum?: number }, by: number): number => Math.max(0, Math.min(hp.maximum ?? Infinity, hp.value + by))
