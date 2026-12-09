<!--
  One character on the GM's Players overview (step 6.1, decided 2026-12-06, the user): name, playbook,
  level; HP with − / + and the debilities to tick right here (damage in a fight); armor, XP, load,
  damage die; the weapons carried with their tags. The name opens the full sheet.
-->
<script lang="ts">
  import RailCard from '../../blocks/RailCard.svelte'
  import { linkKey } from '../../../core/notes'
  import { hpAfter, overviewOf } from '../../../core/overview'
  import { steadings } from '../../steadings.svelte'
  import { rollValue } from '../../../core/steading'
  import { textIn } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import DeathsDoorText from '../../blocks/DeathsDoorText.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'
  import { go } from '../../router.svelte'

  let { session }: { session: CharacterSession } = $props()
  const character = $derived(session.character)
  const steadingNow = $derived(steadings.current[character.campaignId])
  const view = $derived(overviewOf(character, getEntry, undefined, steadingNow ? rollValue(steadingNow, 'Prosperity').value : undefined))
  const down = $derived(view.hp ? view.hp.value === 0 : false)
  // At 0 HP the character is dying: Death's Door to unfold (decided 2026-12-06, the user).
  let door = $state(false)
</script>

<article class="card" class:down>
  <RailCard noteKey={linkKey({ kind: 'character', id: character.id })}>
  <div class="inner">
  <header>
    <button type="button" class="name" onclick={() => go({ screen: 'character', characterId: character.id })}>{character.name || t('character.unnamed')}</button>
    <span class="sub">{view.playbook ? textIn(view.playbook.name, bookLanguage()) : ''} · {t('character.level')} {view.level}</span>
  </header>

  {#if view.hp}
    {@const hp = view.hp}
    <div class="hp">
      <button type="button" class="step" aria-label={t('overview.hpDown')} title={t('overview.hpDown')} disabled={hp.value <= 0} onclick={() => session.set(hp.reference, hpAfter(hp, -1))}>−</button>
      <span class="value"><span class="lab">HP</span> <strong>{hp.value}</strong>{#if hp.maximum}<span class="of">/{hp.maximum}</span>{/if}</span>
      <button type="button" class="step" aria-label={t('overview.hpUp')} title={t('overview.hpUp')} disabled={hp.maximum !== undefined && hp.value >= hp.maximum} onclick={() => session.set(hp.reference, hpAfter(hp, 1))}>+</button>
    </div>
  {/if}

  {#if down && view.playbook}
    <button type="button" class="door" aria-expanded={door} onclick={() => (door = !door)}>☠ {t('deathsDoor.title')} {door ? '▾' : '▸'}</button>
    {#if door}<div class="door-text"><DeathsDoorText playbook={view.playbook} values={character.values} /></div>{/if}
  {/if}

  <dl class="numbers">
    {#if view.armor !== undefined}<div><dt>{t('sheet.armor')}</dt><dd>{view.armor}</dd></div>{/if}
    {#if view.xp}<div><dt>XP</dt><dd>{view.xp.value}/{view.xp.needed}</dd></div>{/if}
    <div><dt>{t('gear.load')}</dt><dd class:heavy={view.load.level >= 2}>{view.load.total} ◇ <span class="muted">{t(`overview.load.${view.load.level}`)}</span></dd></div>
    {#if view.damageDie}<div><dt>{t('overview.damage')}</dt><dd>{view.damageDie}</dd></div>{/if}
  </dl>

  {#if view.debilities.length}
    <div class="debilities" role="group" aria-label={t('overview.debilities')}>
      {#each view.debilities as debility (debility.id)}
        <button type="button" class="chip" class:on={debility.marked} aria-pressed={debility.marked} onclick={() => session.set(debility.reference, !debility.marked)}><BookText text={debility.label} /></button>
      {/each}
    </div>
  {/if}

  <div class="weapons">
    {#each view.weapons as weapon (weapon.key)}
      <p>⚔ <strong><BookText text={weapon.name} /></strong>{#if weapon.tags}{' '}<span class="muted"><BookText text={weapon.tags} /></span>{/if}</p>
    {:else}
      <p class="muted">{t('overview.noWeapons')}</p>
    {/each}
  </div>
  {#if session.saveError}<p class="error" role="alert">{t('overview.saveError')}</p>{/if}
  </div>
  </RailCard>
</article>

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
    border-radius: var(--radius);
    padding: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
  .card.down {
    border-color: var(--color-bad);
  }
  header {
    display: flex;
    flex-direction: column;
  }
  .name {
    border: none;
    background: none;
    padding: 0;
    font: inherit;
    font-size: var(--font-size-large);
    font-weight: 700;
    color: var(--color-accent);
    text-align: left;
    cursor: pointer;
    text-decoration: underline;
    text-decoration-color: transparent;
  }
  .name:hover {
    text-decoration-color: currentColor;
  }
  .sub,
  .muted,
  .of {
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
  .lab {
    font-size: var(--font-size-small);
    color: var(--color-muted);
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
  .door {
    font: inherit;
    font-weight: 700;
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-bad);
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-bad);
    cursor: pointer;
  }
  .door-text {
    font-size: var(--font-size-small);
  }
  .numbers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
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
  dd.heavy {
    color: var(--color-bad);
  }
  .debilities {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    min-height: 2rem;
    padding: 2px var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-muted);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-bad);
    border-color: var(--color-bad);
    color: var(--color-on-accent);
  }
  .weapons p {
    margin: 0 0 2px;
  }
  .error {
    color: var(--color-bad);
    font-size: var(--font-size-small);
    margin: 0;
  }
</style>
