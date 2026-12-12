// The dice on screen (DICE.md, step 3.1): a tap on a roll asks first whether advantage or
// disadvantage applies (decided 2026-12-06, replacing the two switches: each roll is asked on its
// own, so a move's advantage never carries into its damage, p. 230); the extra damage picked, kept
// until untapped; the result shown in the panel; and each character's last 50 rolls, kept on this
// device only (decided 2026-12-06: not in the exported character file).
import type { DamageBonus, Weapon } from '../core/damage'
import { addToHistory, fairRandom, rollDamage, rollStat, type Edge, type RollResult } from '../core/dice'
import { nowText } from '../core/ids'
import type { LocalizedText } from '../core/model'
import { loadPref, savePref } from './devicePrefs'

const historyKey = (characterId: string) => `rolls/${characterId}`

/** A roll tapped, waiting for the answer: advantage, normal or disadvantage. */
export type RollRequest =
  | { kind: 'stat'; stat: string; modifier: number; debility: boolean; move?: { entryId: string; rollId: string }; rolled?: () => void }
  | { kind: 'damage'; die: string }

class Dice {
  /** The roll asked about (the dialog is open while set). */
  asking: RollRequest | undefined = $state()
  /** Where the result card goes: the middle of the window the roll was asked in (decided 2026-12-06). */
  anchor: { x: number; y: number; below?: boolean } | undefined = $state()
  /** Extra damage picked (Payback +1d4, a sword's +1): stays until untapped. */
  bonuses: DamageBonus[] = $state([])
  /** The weapon the attack is made with: its +damage and piercing go into the roll. Stays until untapped. */
  weapon: Weapon | undefined = $state()
  /** The roll shown in the panel. */
  result: RollResult | undefined = $state()
  /** The panel shows the history instead of the result. */
  showHistory = $state(false)
  history: RollResult[] = $state([])
  /** How many result panels are on screen: rolls outside a character (a place's moves on the GM screen) need one. */
  panels = $state(0)
  /** Mark XP was tapped for the roll shown (so it can be undone). */
  xpMarked = $state(false)
  private characterId = ''

  /** Opens a character's dice: its history, a fresh switch. */
  open(characterId: string): void {
    if (characterId === this.characterId) return
    this.characterId = characterId
    this.history = loadPref<RollResult[]>(historyKey(characterId), [])
    this.result = undefined
    this.showHistory = false
    this.asking = undefined
    this.bonuses = []
    this.weapon = undefined
  }

  private keep(roll: RollResult): void {
    this.result = roll
    this.showHistory = false
    this.xpMarked = false
    this.history = addToHistory(this.history, roll)
    savePref(historyKey(this.characterId), this.history)
  }

  /** A stat roll, asked about first; from a move, `move` says which (its band text is shown, step 3.3). */
  //  `rolled` runs once the dice are rolled, not when the question is cancelled (spending Favor, 9.2).
  stat(stat: string, modifier: number, debility: boolean, move?: { entryId: string; rollId: string }, rolled?: () => void): void {
    this.asking = { kind: 'stat', stat, modifier, debility, ...(move ? { move } : {}), ...(rolled ? { rolled } : {}) }
  }

  /** A damage roll, asked about first. */
  damage(die: string): void {
    this.asking = { kind: 'damage', die }
  }

  /** An opponent's attack on the GM screen (step 6.4): its own dice and piercing, nothing picked before. */
  //  The character's own extra damage stays picked for their next roll but doesn't go into this one.
  attack(die: string, name: LocalizedText, piercing?: number): void {
    if (!this.weapon?.key.startsWith('attack:')) this.weaponBefore = this.weapon
    this.weapon = { key: `attack:${die}:${name.en}`, name, ...(piercing ? { piercing } : {}) }
    this.damage(die)
  }

  /** The weapon the character had picked before an attack was rolled, given back after it. */
  private weaponBefore: Weapon | undefined
  private endAttack(): void {
    this.weapon = this.weaponBefore
    this.weaponBefore = undefined
  }

  /** Rolls what was asked about, with the edge chosen (a debility is added on top: they can cancel). */
  roll(edge: Edge): void {
    const request = this.asking
    this.asking = undefined
    if (!request) return
    if (request.kind === 'stat') {
      const { stat, modifier, debility, move } = request
      this.keep({ ...rollStat(stat, modifier, debility, edge, fairRandom), ...(move ? { move } : {}), at: nowText() })
      request.rolled?.()
      return
    }
    const weapon = this.weapon
    const attack = weapon?.key.startsWith('attack:') ?? false
    const own = attack ? [] : this.bonuses
    const all = [...own, ...(weapon?.bonus ? [weapon.bonus] : [])]
    const sides = all.flatMap((b) => (b.sides ? [b.sides] : []))
    const flat = all.reduce((sum, b) => sum + (b.flat ?? 0), 0)
    const roll = rollDamage(request.die, edge, sides, fairRandom, flat)
    if (!roll) return
    const sources = own.map((b) => b.name)
    const piercing = typeof weapon?.piercing === 'number' && weapon.piercing > 0 ? weapon.piercing : undefined
    this.keep({ ...roll, ...(sources.length ? { sources } : {}), ...(weapon ? { weapon: weapon.name } : {}), ...(piercing ? { piercing } : {}), at: nowText() })
    // An attack (an opponent's, a follower's) is for this roll only: the character's next roll starts clean.
    if (attack) this.endAttack()
  }

  cancel(): void {
    this.asking = undefined
    if (this.weapon?.key.startsWith('attack:')) this.endAttack()
  }

  isPicked(bonus: DamageBonus): boolean {
    return this.bonuses.some((b) => b.key === bonus.key)
  }

  toggleBonus(bonus: DamageBonus): void {
    this.bonuses = this.isPicked(bonus) ? this.bonuses.filter((b) => b.key !== bonus.key) : [...this.bonuses, bonus]
  }

  /** Picks the weapon the attack is made with, or lets go of it when tapped again. */
  toggleWeapon(weapon: Weapon): void {
    this.weapon = this.weapon?.key === weapon.key ? undefined : weapon
  }

  /** The extra damage on the next roll, as written: "+1d4 +1". */
  extras(): string[] {
    const amount = (b: Pick<DamageBonus, 'sides' | 'flat'>) => (b.sides ? `+1d${b.sides}` : `+${b.flat}`)
    return [...this.bonuses, ...(this.weapon?.bonus ? [this.weapon.bonus] : [])].map(amount)
  }

  openHistory(): void {
    this.showHistory = true
  }

  close(): void {
    this.result = undefined
    this.showHistory = false
  }
}

export const dice = new Dice()
