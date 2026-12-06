<!--
  One opponent on the GM screen's overview (step 6.4, decided 2026-12-06, the user: opponents as cards
  under the players): name (with its number), HP − / +, armor, its attacks (a tap rolls the damage in
  the dice panel), a note; the name unfolds the monster's full text. At 0 HP it is struck through
  (the overview puts it below the ones still standing). ✕ takes it out of the fight.
-->
<script lang="ts">
  import { germanTag } from '../../../core/customItems'
  import { textIn } from '../../../core/model'
  import { attackDice, type Opponent } from '../../../core/opponents'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import { dice } from '../../dice.svelte'

  let { opponent, onchange, onremove }: { opponent: Opponent; onchange: (change: Partial<Omit<Opponent, 'id'>>) => void; onremove: () => void } = $props()
  const entry = $derived(opponent.entryId ? getEntry(opponent.entryId) : undefined)
  const down = $derived(opponent.hp <= 0)
  let open = $state(false)
  const lang = $derived(bookLanguage())
  const tag = (tag: string) => (lang === 'de' ? germanTag(tag) : tag)
  const name = $derived(`${textIn(opponent.name, lang)}${opponent.number ? ` ${opponent.number}` : ''}`)

  function roll(event: MouseEvent, attack: Opponent['damage'][number]) {
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect()
    dice.anchor = { x: r.left + r.width / 2, y: r.bottom + 8, below: true }
    dice.attack(attackDice(attack), { en: `${opponent.name.en}${opponent.number ? ` ${opponent.number}` : ''}${attack.label ? `: ${attack.label.en}` : ''}`, ...(opponent.name.de ? { de: `${opponent.name.de}${opponent.number ? ` ${opponent.number}` : ''}${attack.label ? `: ${attack.label.de ?? attack.label.en}` : ''}` } : {}) }, attack.piercing)
  }
</script>

<article class="card" class:down>
  <header>
    {#if entry}
      <button type="button" class="name" aria-expanded={open} onclick={() => (open = !open)}>{open ? '▾' : '▸'} {name}</button>
    {:else}
      <span class="name plain">{name}</span>
    {/if}
    <button type="button" class="remove" aria-label={t('fight.remove', { name })} title={t('fight.remove', { name })} onclick={onremove}>✕</button>
  </header>

  <div class="hp">
    <button type="button" class="step" aria-label={t('overview.hpDown')} title={t('overview.hpDown')} disabled={opponent.hp <= 0} onclick={() => onchange({ hp: Math.max(0, opponent.hp - 1) })}>−</button>
    <span class="value"><span class="lab">HP</span> <strong>{opponent.hp}</strong>{#if opponent.maximumHp !== undefined}<span class="of">/{opponent.maximumHp}</span>{/if}</span>
    <button type="button" class="step" aria-label={t('overview.hpUp')} title={t('overview.hpUp')} disabled={opponent.maximumHp !== undefined && opponent.hp >= opponent.maximumHp} onclick={() => onchange({ hp: opponent.hp + 1 })}>+</button>
  </div>

  <dl class="numbers">
    <div><dt>{t('sheet.armor')}</dt><dd>{opponent.armor}</dd></div>
  </dl>

  {#if opponent.damage.length}
    <div class="attacks">
      {#each opponent.damage as attack, i (i)}
        <button type="button" class="attack" title={t('fight.rollDamage')} onclick={(event) => roll(event, attack)}>
          🎲 {#if attack.label}<BookText text={attack.label} />{' '}{/if}<strong>{attackDice(attack)}</strong>
          {#if attack.tags.length || attack.piercing || attack.advantage}
            <span class="muted">({[...attack.tags.map(tag), ...(attack.piercing ? [t('sheet.piercing', { count: attack.piercing })] : []), ...(attack.advantage ? [t(`fight.${attack.advantage}`)] : [])].join(', ')})</span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}

  <input class="note" type="text" value={opponent.note} placeholder={t('fight.note')} aria-label={t('fight.note')} onchange={(event) => onchange({ note: event.currentTarget.value })} />

  {#if open && entry}<div class="full"><EntryCard {entry} /></div>{/if}
</article>

<style>
  .card {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-left: 4px solid var(--color-bad);
    border-radius: var(--radius);
    padding: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
  .card.down {
    opacity: 0.55;
  }
  .card.down .name {
    text-decoration: line-through;
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .name {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: var(--font-size-large);
    font-weight: 700;
    color: var(--color-ink);
    text-align: left;
    cursor: pointer;
  }
  .name.plain {
    cursor: default;
  }
  .remove {
    border: none;
    background: none;
    color: var(--color-muted);
    font: inherit;
    cursor: pointer;
    padding: 0 var(--space-1);
  }
  .muted,
  .of,
  .lab {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .hp {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
  }
  .hp .value {
    font-size: var(--font-size-large);
  }
  .step {
    font: inherit;
    font-size: var(--font-size-large);
    width: 3rem;
    min-height: 2.5rem;
    border: none;
    background: none;
    color: var(--color-ink);
    cursor: pointer;
  }
  .step:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .numbers {
    display: flex;
    gap: var(--space-4);
    margin: 0;
  }
  .numbers div {
    display: flex;
    flex-direction: column;
  }
  dt {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  dd {
    margin: 0;
    font-weight: 600;
  }
  .attacks {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .attack {
    font: inherit;
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-ink);
    cursor: pointer;
  }
  .attack:hover {
    border-color: var(--color-accent);
  }
  .note {
    font: inherit;
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    color: var(--color-ink);
    width: 100%;
    box-sizing: border-box;
  }
  .full {
    border-top: 1px solid var(--color-line);
    padding-top: var(--space-2);
  }
</style>
