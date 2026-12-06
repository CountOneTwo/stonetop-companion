// The dice on screen (DICE.md, step 3.1): the advantage switches (one for stat/move rolls, one for
// damage rolls: the book grants them separately, p. 230), the extra damage picked, both kept after a
// roll until changed (decided 2026-12-06), the result shown in the panel, and each character's last 50 rolls, kept on this device
// only (decided 2026-12-06: not in the exported character file).
import type { DamageBonus } from '../core/damage'
import { addToHistory, fairRandom, rollDamage, rollStat, type Edge, type RollResult } from '../core/dice'
import { nowText } from '../core/ids'
import { loadPref, savePref } from './devicePrefs'

const historyKey = (characterId: string) => `rolls/${characterId}`

class Dice {
  /** Advantage/disadvantage for stat and move rolls: stays until changed. */
  next: Edge = $state(0)
  /** Advantage/disadvantage for damage rolls ("advantage on your damage roll"): stays until changed. */
  damageEdge: Edge = $state(0)
  /** Extra damage picked (Payback +1d4, a sword's +1): stays until untapped. */
  bonuses: DamageBonus[] = $state([])
  /** The roll shown in the panel. */
  result: RollResult | undefined = $state()
  /** The panel shows the history instead of the result. */
  showHistory = $state(false)
  history: RollResult[] = $state([])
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
    this.next = 0
    this.damageEdge = 0
    this.bonuses = []
  }

  private keep(roll: RollResult): void {
    this.result = roll
    this.showHistory = false
    this.xpMarked = false
    this.history = addToHistory(this.history, roll)
    savePref(historyKey(this.characterId), this.history)
  }

  /** A stat roll; from a move, `move` says which (its band text is shown, step 3.3). */
  stat(stat: string, modifier: number, debility: boolean, move?: { entryId: string; rollId: string }): void {
    this.keep({ ...rollStat(stat, modifier, debility, this.next, fairRandom), ...(move ? { move } : {}), at: nowText() })
  }

  damage(die: string): void {
    const sides = this.bonuses.flatMap((b) => (b.sides ? [b.sides] : []))
    const flat = this.bonuses.reduce((sum, b) => sum + (b.flat ?? 0), 0)
    const roll = rollDamage(die, this.damageEdge, sides, fairRandom, flat)
    if (!roll) return
    const sources = this.bonuses.map((b) => b.name)
    this.keep({ ...roll, ...(sources.length ? { sources } : {}), at: nowText() })
  }

  isPicked(bonus: DamageBonus): boolean {
    return this.bonuses.some((b) => b.key === bonus.key)
  }

  toggleBonus(bonus: DamageBonus): void {
    this.bonuses = this.isPicked(bonus) ? this.bonuses.filter((b) => b.key !== bonus.key) : [...this.bonuses, bonus]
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
