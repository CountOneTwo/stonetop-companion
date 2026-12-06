// Where extra damage comes from, for the damage roll (decided 2026-12-06): the book's moves say when
// you deal more ("deal +1d4 damage", Clash's "1d6 extra damage"), and weapons have "+1 damage" in
// their tags. The damage card offers the bonuses this character has, each named after where it comes
// from, with the sentence that says when it applies. Read from:
//   - Clash (every character has it): strike hard and fast, +1d6;
//   - the character's taken moves (playbook, inserts, moves from other playbooks);
//   - picked options of the playbook (a background: the Heavy's Blood-Soaked Past, +1d4);
// Weapons are not bonuses but picked as the one this attack is made with (decided 2026-12-06, the
// user found an "x piercing" bow missing on the damage roll): see `weaponsCarried`.
import { withPiercing, type Carried } from './load'
import type { Block, BlockValue, CheckboxBlock, ChoiceBlock, Entry, LocalizedText, TextBlock } from './model'
import { listedEntryIds, pickedOptions, timesTicked, valueReference } from './sheet'

export type DamageBonus = {
  key: string
  /** Where it comes from: "Payback", "Clash: strike hard", "Sword". */
  name: LocalizedText
  /** A shorter name where room is tight (a phone): "Strike hard". */
  short?: LocalizedText
  /** A bonus die (4 for +1d4), or a flat bonus. */
  sides?: number
  flat?: number
  /** When it applies, as the book says it. */
  when?: LocalizedText
}

const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const bonusPattern = /\+\s?(?:1?d(\d+)|(\d+))\s+damage/i

/** "+1d4 damage" → { sides: 4 }; "+2 damage" → { flat: 2 }. */
export function bonusIn(text: string): Pick<DamageBonus, 'sides' | 'flat'> | undefined {
  const m = bonusPattern.exec(plain(text))
  if (!m) return undefined
  return m[1] ? { sides: Number(m[1]) } : { flat: Number(m[2]) }
}

/** The first text in these blocks (and options under them) that gives extra damage. */
function firstBonusText(blocks: Block[], intoChoices = true): TextBlock | undefined {
  for (const block of blocks) {
    if (block.type === 'text' && bonusIn(block.text.en)) return block
    if (block.type === 'choice' && intoChoices) {
      for (const option of block.options) {
        if (bonusIn(option.label.en)) return { id: option.id, type: 'text', style: 'paragraph', text: option.label }
        const inner = option.details && firstBonusText(option.details)
        if (inner) return inner
      }
    }
  }
  return undefined
}

const boxOf = (entry: Entry | undefined) => (entry?.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)
const asText = (text: LocalizedText): LocalizedText => ({ en: plain(text.en), ...(text.de ? { de: plain(text.de) } : {}) })

/** The damage bonuses a character has, in this order: Clash, taken moves, playbook picks. */
export function damageBonuses(
  playbook: Entry | undefined,
  inserts: Entry[],
  values: Record<string, BlockValue>,
  entryOf: (id: string) => Entry | undefined,
): DamageBonus[] {
  const out: DamageBonus[] = []
  const clash = entryOf('move/clash')
  if (clash) {
    const strike = JSON.stringify(clash.blocks).match(/"en":"(Strike hard and fast[^"]*)"(?:,"de":"([^"]*)")?/)
    out.push({ key: 'clash', name: { en: `${clash.name.en}: strike hard`, de: `${clash.name.de ?? clash.name.en}: hart zuschlagen` }, short: { en: 'Strike hard', de: 'Hart zuschlagen' }, sides: 6, when: strike ? { en: plain(strike[1]), ...(strike[2] ? { de: plain(strike[2]) } : {}) } : undefined })
  }
  // Taken moves: their box ticked (or printed ticked on the character's own sheet).
  const own = [playbook, ...inserts].filter((e): e is Entry => !!e)
  const moveIds = new Set(own.flatMap(listedEntryIds))
  const taken = (move: Entry) => {
    const box = boxOf(move)
    return !!box && timesTicked(values[valueReference(move.id, box.id)], box.startsChecked && moveIds.has(move.id)) > 0
  }
  const candidates = new Set<string>([...moveIds, ...Object.keys(values).filter((k) => k.startsWith('move/')).map((k) => k.split('#')[0])])
  for (const id of candidates) {
    const move = entryOf(id)
    if (!move || move.kind !== 'move' || move.id === 'move/clash' || !taken(move)) continue
    const text = firstBonusText(move.blocks)
    const bonus = text && bonusIn(text.text.en)
    if (bonus) out.push({ key: move.id, name: move.name, ...bonus, when: asText(text.text) })
  }
  // The playbook's picked options (a background); not gear (◇), which counts as a weapon carried below.
  if (playbook) {
    for (const block of playbook.blocks) {
      if (block.type !== 'choice') continue
      const picked = pickedOptions(values[valueReference(playbook.id, block.id)], block as ChoiceBlock)
      for (const option of (block as ChoiceBlock).options.filter((o) => picked.includes(o.id) && !o.load)) {
        const text = option.details && firstBonusText(option.details, false)
        const bonus = text && bonusIn(text.text.en)
        if (bonus) out.push({ key: `${playbook.id}#${block.id}/${option.id}`, name: asText(option.label), ...bonus, when: asText(text.text) })
      }
    }
  }
  return out
}

/** A weapon carried, to pick as the one the attack is made with. */
export type Weapon = {
  key: string
  /** Its name without the tags: "Sword", "Bow & iron arrows". */
  name: LocalizedText
  /** Its "+N damage", added when it is picked. */
  bonus?: Pick<DamageBonus, 'sides' | 'flat'>
  /** Its piercing, with "x" read from the Prosperity; 'x' while no Prosperity is ticked. */
  piercing?: number | 'x'
  /** Its tags as printed, with x put in. */
  tags?: LocalizedText
}

/** "(near, x piercing)" → 'x' (or the Prosperity's x, at least 0); "(hand, 1 piercing)" → 1. */
export function piercingIn(text: string, prosperity: number | undefined): number | 'x' | undefined {
  const m = /\b(\d+|x)\s+piercing\b/i.exec(plain(text))
  if (!m) return undefined
  if (m[1].toLowerCase() !== 'x') return Number(m[1])
  return prosperity === undefined ? 'x' : Math.max(0, prosperity)
}

/** The weapons among what is carried (a write-in line named by what is written on it). */
export function weaponsCarried(carried: Carried[], prosperity: number | undefined): Weapon[] {
  const name = (s = '') => plain(s).replace(/\s*[,(].*$/, '')
  return carried
    .filter((c) => c.weapon)
    .map((thing) => {
      const text = `${thing.name.en} ${thing.details?.en ?? ''}`
      const bonus = bonusIn(text)
      const piercing = piercingIn(text, prosperity)
      const label: LocalizedText = thing.written ? { en: thing.written } : { en: name(thing.name.en), ...(thing.name.de ? { de: name(thing.name.de) } : {}) }
      return {
        key: thing.key,
        name: label,
        ...(bonus ? { bonus } : {}),
        ...(piercing !== undefined ? { piercing } : {}),
        ...(thing.details ? { tags: asText(withPiercing(thing.details, prosperity)) } : {}),
      }
    })
    .filter((w) => w.name.en)
}
