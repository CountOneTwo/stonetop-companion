<!--
  One opponent on the GM screen's overview (step 6.4, decided 2026-12-06, the user: opponents as cards
  under the players): name (with its number), HP − / +, armor, its attacks (a tap rolls the damage in
  the dice panel), a note; the name unfolds the monster's full text. At 0 HP it is struck through
  (the overview puts it below the ones still standing). ✕ takes it out of the fight.
  Set up and copied (GM_SCREEN.md 4a, the user): the instinct always shows, the moves by their first
  line, ▸ unfolds them in full with the special qualities and traits; ⚙ sets it up (the book's picks,
  numbers, attacks, moves), ⧉ copies it with its setup.
-->
<script lang="ts">
  import { saveWhileTyping } from '../../pendingSaves'
  import { germanTag } from '../../../core/customItems'
  import RailCard from '../../blocks/RailCard.svelte'
  import { textIn } from '../../../core/model'
  import { attackDice, type Opponent } from '../../../core/opponents'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import { dice } from '../../dice.svelte'
  import OpponentSetup from './OpponentSetup.svelte'

  let { opponent, onchange, onremove, oncopy, onsetup }: { opponent: Opponent; onchange: (change: Partial<Omit<Opponent, 'id'>>) => void; onremove: () => void; oncopy: () => void; onsetup: (next: Opponent) => void } = $props()
  let setupOpen = $state(false)
  let more = $state(false)
  const moves = $derived(opponent.moves ?? [])
  const traits = $derived(opponent.traits ?? [])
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
  <RailCard noteKey={opponent.entryId ?? `opponent:${opponent.id}`} report={entry}>
  <div class="inner">
  <header>
    {#if entry}
      <button type="button" class="name" aria-expanded={open} onclick={() => (open = !open)}>{open ? '▾' : '▸'} {name}</button>
    {:else}
      <span class="name plain">{name}</span>
    {/if}
    <span class="tools">
      <button type="button" class="remove" aria-label={t('fight.setUp', { name })} title={t('fight.setUp', { name })} onclick={() => (setupOpen = true)}>⚙</button>
      <button type="button" class="remove" aria-label={t('fight.copy', { name })} title={t('fight.copy', { name })} onclick={oncopy}>⧉<span class="pc-label">{t('fight.copyShort')}</span></button>
      <button type="button" class="remove" aria-label={t('fight.remove', { name })} title={t('fight.remove', { name })} onclick={onremove}>✕</button>
    </span>
  </header>

  <div class="hp">
    <button type="button" class="step" aria-label={t('overview.hpDown')} title={t('overview.hpDown')} disabled={opponent.hp <= 0} onclick={() => onchange({ hp: Math.max(0, opponent.hp - 1) })}>−</button>
    <span class="value"><span class="lab">HP</span> <strong>{opponent.hp}</strong>{#if opponent.maximumHp !== undefined}<span class="of">/{opponent.maximumHp}</span>{/if}</span>
    <button type="button" class="step" aria-label={t('overview.hpUp')} title={t('overview.hpUp')} disabled={opponent.maximumHp !== undefined && opponent.hp >= opponent.maximumHp} onclick={() => onchange({ hp: opponent.hp + 1 })}>+</button>
  </div>

  <dl class="numbers">
    <div><dt>{t('sheet.armor')}</dt><dd>{opponent.armor}</dd></div>
  </dl>

  {#if opponent.instinct?.length}
    <p class="instinct"><span class="lab">{t('fight.instinct')}</span> {#each opponent.instinct as text, i (i)}{#if i}; {/if}<BookText {text} />{/each}</p>
  {/if}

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

  {#if moves.length || traits.length}
    <div class="moves" class:more>
      <ul>
        {#each moves as text, i (i)}<li><BookText {text} /></li>{/each}
      </ul>
      {#if more && traits.length}
        <ul class="traits">
          {#each traits as text, i (i)}<li><BookText {text} /></li>{/each}
        </ul>
      {/if}
      <button type="button" class="more" aria-expanded={more} onclick={() => (more = !more)}>{more ? `▾ ${t('fight.less')}` : `▸ ${t('fight.more')}`}</button>
    </div>
  {/if}

  <input class="note" type="text" value={opponent.note} placeholder={t('fight.note')} aria-label={t('fight.note')} use:saveWhileTyping={(note) => onchange({ note })} />

  {#if open && entry}<div class="full"><EntryCard {entry} /></div>{/if}
  </div>
  </RailCard>
</article>

<OpponentSetup {opponent} {entry} bind:open={setupOpen} onsave={onsetup} />

<style>
  .inner {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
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
  .tools {
    display: flex;
    flex-shrink: 0;
  }
  .instinct {
    margin: 0;
    font-style: italic;
  }
  .instinct .lab {
    font-style: normal;
  }
  .moves ul {
    margin: 0;
    padding-left: 1.1rem;
    font-size: var(--font-size-small);
  }
  .moves:not(.more) li {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .moves .traits {
    margin-top: var(--space-1);
    list-style: '✦ ';
    color: var(--color-muted);
  }
  .more {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: var(--font-size-small);
    color: var(--color-accent);
    cursor: pointer;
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
