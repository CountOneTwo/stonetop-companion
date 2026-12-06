<!--
  ⚙ Setting up one opponent (GM_SCREEN.md 4a, decided 2026-12-06, the user): the monster's tables to
  pick or roll (the numbers follow: Huge +4 HP and +2 damage, Scales armor 3, a new attack …), then its
  numbers, attacks and moves to change by hand. Changing a pick starts the numbers over from the book
  with the picks. Saving keeps the damage it has taken.
-->
<script lang="ts">
  import { germanTag, knownTags } from '../../../core/customItems'
  import { textIn, type DamageRoll, type Entry, type LocalizedText } from '../../../core/model'
  import { tablesOf } from '../../../core/monsterOptions'
  import { attackDice, opponentOf, withSetup, type Opponent } from '../../../core/opponents'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import Dialog from '../../blocks/Dialog.svelte'
  import MonsterPicks from './MonsterPicks.svelte'

  let { opponent, entry, open = $bindable(false), onsave }: { opponent: Opponent; entry?: Entry; open?: boolean; onsave: (next: Opponent) => void } = $props()

  type Row = { label: string; dice: string; tags: string }
  const lang = $derived(bookLanguage())
  const de = $derived(lang === 'de')
  let picks: Record<string, string[]> = $state({})
  let name = $state('')
  let maximumHp: number | undefined = $state()
  let armor = $state(0)
  let attacks: Row[] = $state([])
  let moves: string[] = $state([])
  // Rows kept as they were (so an untouched one keeps both languages and its exact tags).
  let original: { attacks: DamageRoll[]; moves: LocalizedText[] } = { attacks: [], moves: [] }
  let instinct: LocalizedText[] | undefined
  let traits: LocalizedText[] | undefined

  const tagText = (a: DamageRoll) => [...a.tags.map((tag) => (de ? germanTag(tag) : tag)), ...(a.piercing ? [`${a.piercing} ${de ? 'durchdringend' : 'piercing'}`] : [])].join(', ')
  const rowOf = (a: DamageRoll): Row => ({ label: a.label ? textIn(a.label, lang) : '', dice: attackDice(a), tags: tagText(a) })

  function fill(from: Opponent) {
    name = textIn(from.name, lang)
    maximumHp = from.maximumHp
    armor = from.armor
    original = { attacks: from.damage, moves: from.moves ?? [] }
    attacks = from.damage.map(rowOf)
    moves = (from.moves ?? []).map((m) => textIn(m, lang))
    instinct = from.instinct
    traits = from.traits
  }
  // Each time the dialog opens: start from the opponent as it is.
  $effect(() => {
    if (!open) return
    picks = structuredClone($state.snapshot(opponent.picks) ?? {})
    fill(opponent)
  })
  const repick = () => entry && fill(opponentOf(entry, undefined, $state.snapshot(picks)))

  const english = (tag: string) => knownTags.find((k) => k.de === tag)?.en ?? tag
  function attackOf(row: Row, i: number): DamageRoll | undefined {
    const before = original.attacks[i]
    if (before && JSON.stringify(rowOf(before)) === JSON.stringify(row)) return before
    const m = /^\s*(\d*d\d+)\s*(?:([+-])\s*(\d+))?\s*$/.exec(row.dice)
    if (!m) return undefined
    const roll: DamageRoll = { dice: m[1], tags: [] }
    if (m[3]) roll.bonus = Number(m[3]) * (m[2] === '-' ? -1 : 1)
    if (before?.advantage) roll.advantage = before.advantage
    for (const tag of row.tags.split(',').map((s) => s.trim()).filter(Boolean)) {
      const piercing = /^(\d+)\s+(piercing|durchdringend)$/.exec(tag)
      if (piercing) roll.piercing = Number(piercing[1])
      else roll.tags.push(english(tag))
    }
    if (row.label.trim()) roll.label = before?.label && textIn(before.label, lang) === row.label.trim() ? before.label : { en: row.label.trim() }
    return roll
  }
  const moveOf = (text: string, i: number): LocalizedText | undefined => {
    const before = original.moves[i]
    if (before && textIn(before, lang) === text) return before
    return text.trim() ? { en: text.trim() } : undefined
  }
  const badDice = $derived(attacks.some((row) => !/^\s*\d*d\d+\s*(?:[+-]\s*\d+)?\s*$/.test(row.dice)))

  function save() {
    const setup: Opponent = {
      ...$state.snapshot(opponent),
      name: entry ? opponent.name : name.trim() ? { en: name.trim() } : opponent.name,
      hp: maximumHp ?? opponent.hp,
      ...(maximumHp !== undefined ? { maximumHp } : {}),
      armor: Math.max(0, Math.round(armor) || 0),
      damage: attacks.map(attackOf).filter((a): a is DamageRoll => !!a),
      moves: moves.map(moveOf).filter((m): m is LocalizedText => !!m),
      ...(instinct ? { instinct } : {}),
      ...(traits ? { traits } : {}),
      ...(Object.keys(picks).length ? { picks: $state.snapshot(picks) } : {}),
    }
    if (maximumHp === undefined) delete setup.maximumHp
    if (!Object.keys(picks).length) delete setup.picks
    onsave(withSetup(opponent, JSON.parse(JSON.stringify(setup))))
  }
  const title = $derived(t('fight.setUp', { name: `${textIn(opponent.name, lang)}${opponent.number ? ` ${opponent.number}` : ''}` }))
</script>

<Dialog {title} bind:open wide confirmLabel={t('fight.save')} confirmDisabled={badDice} onconfirm={save}>
  {#if entry && tablesOf(entry).length}
    <p class="hint">{t('fight.picksHint')}</p>
    <MonsterPicks {entry} bind:picks onchange={repick} />
  {/if}
  {#if !entry}<label class="field">{t('campaign.name')} <input type="text" bind:value={name} /></label>{/if}
  <div class="row">
    <label class="field">{t('fight.maximumHp')} <input type="number" min="0" value={maximumHp ?? ''} oninput={(event) => (maximumHp = event.currentTarget.value === '' ? undefined : Math.max(0, Number(event.currentTarget.value)))} /></label>
    <label class="field">{t('sheet.armor')} <input type="number" min="0" bind:value={armor} /></label>
  </div>

  <p class="section">{t('fight.attacks')}</p>
  {#each attacks as row, i (i)}
    <div class="attack">
      <input type="text" bind:value={row.label} placeholder={t('fight.attackName')} aria-label={t('fight.attackName')} />
      <input type="text" class="dice" class:bad={!/^\s*\d*d\d+\s*(?:[+-]\s*\d+)?\s*$/.test(row.dice)} bind:value={row.dice} placeholder="d8+2" aria-label={t('overview.damage')} />
      <input type="text" bind:value={row.tags} placeholder={t('fight.tags')} aria-label={t('fight.tags')} />
      <button type="button" class="remove" aria-label={t('fight.removeRow')} title={t('fight.removeRow')} onclick={() => (attacks = attacks.filter((_, j) => j !== i))}>✕</button>
    </div>
  {/each}
  <button type="button" class="add" onclick={() => (attacks = [...attacks, { label: '', dice: 'd6', tags: '' }])}>+ {t('fight.attack')}</button>

  <p class="section">{t('fight.moves')}</p>
  {#each moves as _, i (i)}
    <div class="move">
      <input type="text" bind:value={moves[i]} aria-label={t('fight.move')} />
      <button type="button" class="remove" aria-label={t('fight.removeRow')} title={t('fight.removeRow')} onclick={() => (moves = moves.filter((_, j) => j !== i))}>✕</button>
    </div>
  {/each}
  <button type="button" class="add" onclick={() => (moves = [...moves, ''])}>+ {t('fight.move')}</button>
</Dialog>

<style>
  .hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: 0 0 var(--space-2);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  input {
    font: inherit;
    padding: var(--space-1) var(--space-2);
    color: var(--color-ink);
    min-width: 0;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
  .section {
    font-weight: 700;
    margin: var(--space-3) 0 var(--space-1);
  }
  .attack {
    display: grid;
    grid-template-columns: 2fr 5rem 2fr auto;
    gap: var(--space-1);
    margin-bottom: var(--space-1);
  }
  .move {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-1);
    margin-bottom: var(--space-1);
  }
  .dice.bad {
    border-color: var(--color-bad);
  }
  .remove,
  .add {
    font: inherit;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
    padding: var(--space-1) var(--space-2);
  }
  .add {
    color: var(--color-accent);
    border-color: var(--color-accent);
  }
</style>
