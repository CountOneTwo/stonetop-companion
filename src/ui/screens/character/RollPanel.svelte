<!--
  The roll result (INTERFACE.md A3, DICE.md; step 3.1): on a phone a panel at the bottom of the screen,
  on a PC or tablet a card in the middle of the screen (decided 2026-12-06; a tap beside it closes it), with the dice.
  A tap anywhere on the card closes it too, except on its buttons (history, ⚑, Mark XP, the damage
  card's); no × (decided 2026-12-06, the user). Escape closes it as well. With
  (the dropped one greyed out), the modifier, the total and the band; why there was an edge (debility,
  the switch, both cancelling). On a miss, "Mark XP" (tap again to undo). It stays until closed or the
  next roll. Rolled from a move (step 3.3): the move's name and what the book says for the band
  (with "either way" on a hit, and the list a band refers to). "History" shows this character's last 50 rolls, kept on this device only.
-->
<script lang="ts">
  import type { Character, TrackBlock } from '../../../core/model'
  import type { RollResult } from '../../../core/dice'
  import { trackValue, valueReference } from '../../../core/sheet'
  import { getEntry } from '../../../content/library'
  import { textIn } from '../../../core/model'
  import { bandList, bandTexts, holdSpend, resultsFor, rollName } from '../../../core/moveRolls'
  import BookText from '../../blocks/BookText.svelte'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import { useSheet } from '../../blocks/sheetContext'
  import { dice } from '../../dice.svelte'
  import { reports } from '../../reports.svelte'
  import { tick, untrack } from 'svelte'
  import DamageCard from './DamageCard.svelte'

  /** Without a character: the GM's rolls on the GM screen (opponents' damage, step 6.4). */
  let { character, wide }: { character?: Character; wide: boolean } = $props()
  const sheet = useSheet()
  const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`)
  const time = (at: string) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  // Rolls outside a character (a place's local moves) show their buttons only where a panel shows the result.
  $effect(() => {
    untrack(() => dice.panels++)
    return () => untrack(() => dice.panels--)
  })

  const xpTrack = $derived(character && getEntry(character.playbookId)?.blocks.find((b): b is TrackBlock => b.type === 'track' && b.id === 'xp'))
  const xpAt = $derived(character ? valueReference(character.playbookId, 'xp') : '')
  function markXp() {
    if (!xpTrack) return
    const xp = trackValue(sheet.values[xpAt], xpTrack)
    sheet.set(xpAt, dice.xpMarked ? Math.max(0, xp - 1) : xp + 1)
    dice.xpMarked = !dice.xpMarked
  }

  const edgeText = (roll: RollResult) => {
    if (roll.kind === 'stat' && roll.cancelled) return t('dice.cancelled')
    if (roll.edge === 1) return t('dice.withAdvantage')
    if (roll.edge === -1) return roll.kind === 'stat' && roll.debility ? t('dice.withDebility') : t('dice.withDisadvantage')
    return ''
  }
  const moveOf = (roll: RollResult) => (roll.kind === 'stat' && roll.move ? getEntry(roll.move.entryId) : undefined)
  const what = (roll: RollResult) => {
    if (roll.kind !== 'stat') return `${t('sheet.damage')} ${roll.die}`
    const dice = roll.stat ? `2d6 ${signed(roll.modifier)} (${roll.stat})` : '2d6'
    const move = moveOf(roll)
    return move && roll.move ? `${textIn(rollName(move, roll.move.rollId), bookLanguage())} · ${dice}` : dice
  }
  /** A hit that deals the character's damage (Clash, Let Fly …): the damage roll is offered right here. */
  const dealsDamage = (roll: RollResult) => roll.kind === 'stat' && roll.band !== 'miss' && bookSays(roll).texts.some((text) => /\bdeal (?:your )?damage\b/i.test(text.en))

  /** The card goes where the roll was asked (kept whole on the screen); without a spot, as before. */
  let panel: HTMLElement | undefined = $state()
  const placed = $derived(!!dice.anchor && (!!dice.result || dice.showHistory))
  $effect(() => {
    void dice.result
    void dice.showHistory
    const anchor = dice.anchor
    if (!panel || !anchor) return
    const element = panel
    tick().then(() => {
      const { width, height } = element.getBoundingClientRect()
      const margin = 8
      element.style.left = `${Math.min(Math.max(anchor.x - width / 2, margin), Math.max(margin, window.innerWidth - width - margin))}px`
      element.style.top = `${Math.min(Math.max(anchor.below ? anchor.y : anchor.y - height / 2, margin), Math.max(margin, window.innerHeight - height - margin))}px`
    })
  })
  const bookSays = (roll: RollResult) => {
    const move = moveOf(roll)
    if (roll.kind !== 'stat' || !move || !roll.move) return { texts: [], list: [] }
    const results = resultsFor(move, roll.move.rollId)
    return { texts: bandTexts(results, roll.band), list: bandList(results, roll.band) }
  }
  /** The hold this roll gives and what it can be spent on (Defend's Readiness …), shown under the result. */
  const spendOf = (roll: RollResult) => {
    const move = moveOf(roll)
    return roll.kind === 'stat' && move && roll.move ? holdSpend(move, roll.move.rollId, roll.band) : undefined
  }
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (wide || placed) && !dice.asking && (dice.result || dice.showHistory) && dice.close()} />

{#if dice.result || dice.showHistory}
  {#if wide || placed}<button type="button" class="shade" tabindex="-1" aria-label={t('dice.close')} onclick={() => dice.close()}></button>{/if}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Escape closes it from the keyboard) -->
  <aside onclick={(event) => !(event.target as HTMLElement).closest('button, a, input, select, label') && dice.close()} bind:this={panel} class="panel" class:wide class:placed aria-live="polite" aria-label={t('dice.panel')}>
    <div class="top">
      {#if dice.showHistory}
        <strong>{t('dice.history')}</strong>
        {#if dice.result}<button type="button" class="quiet" onclick={() => (dice.showHistory = false)}>{t('dice.back')}</button>{/if}
      {:else if dice.result}
        <strong>{what(dice.result)}</strong>
        <button type="button" class="quiet" onclick={() => (dice.showHistory = true)}>{t('dice.history')}</button>
        <button type="button" class="close" title={t('report.button')} aria-label={t('report.button')} onclick={() => dice.result && reports.open(moveOf(dice.result), dice.result.kind === 'stat' ? `roll result: ${dice.result.band}${dice.result.stat ? ` (${dice.result.stat})` : ''}` : `damage roll ${dice.result.die}`)}>⚑</button>
      {/if}
    </div>

    {#if dice.showHistory}
      {#if dice.history.length}
        <ol class="history">
          {#each dice.history as roll, n (n)}
            <li>
              <span class="when">{time(roll.at)}</span>
              <span>{what(roll)}</span>
              <span class="faces">
                {#if roll.kind === 'stat'}
                  {#each roll.dice as face, i (i)}<span class="face small" class:dropped={i === roll.dropped}>{face}</span>{/each}
                {:else}
                  {#each roll.main as face, i (i)}<span class="face small" class:dropped={i === roll.dropped}>{face}</span>{/each}
                  {#each roll.extra as e, i (i)}<span class="face small extra">{e.value}</span>{/each}
                {/if}
              </span>
              <strong>= {roll.total}</strong>
              {#if roll.kind === 'stat'}<span class="band {roll.band}">{t(`dice.band.${roll.band}`)}</span>{/if}
              {#if roll.kind === 'damage' && roll.piercing}<span class="piercing">{t('sheet.piercing', { count: roll.piercing })}</span>{/if}
            </li>
          {/each}
        </ol>
      {:else}
        <p class="muted">{t('dice.noHistory')}</p>
      {/if}
    {:else if dice.result}
      {@const roll = dice.result}
      <div class="result">
        <span class="faces">
          {#if roll.kind === 'stat'}
            {#each roll.dice as face, i (i)}<span class="face" class:dropped={i === roll.dropped}>{face}</span>{/each}
            <span class="mod">{signed(roll.modifier)}</span>
          {:else}
            {#each roll.main as face, i (i)}<span class="face" class:dropped={i === roll.dropped}>{face}</span>{/each}
            {#each roll.extra as e, i (i)}<span class="mod">+</span><span class="face extra" title="d{e.sides}">{e.value}</span>{/each}
            {#if roll.bonus}<span class="mod">{signed(roll.bonus)}</span>{/if}
          {/if}
        </span>
        <span class="total">= {roll.total}</span>
        {#if roll.kind === 'damage' && roll.piercing}<span class="piercing">{t('sheet.piercing', { count: roll.piercing })}</span>{/if}
        {#if roll.kind === 'stat'}<span class="band {roll.band}">{t(`dice.band.${roll.band}`)}</span>{/if}
      </div>
      {@const says = bookSays(roll)}
      {#if moveOf(roll) && roll.kind === 'stat' && roll.band === 'miss' && !says.texts.length}
        <div class="says"><p>{t('roll.missDefault')}</p></div>
      {:else if says.texts.length}
        <div class="says">
          {#each says.texts as text, i (i)}<p><BookText {text} /></p>{/each}
          {#if says.list.length}<ul>{#each says.list as item, i (i)}<li><BookText text={item} /></li>{/each}</ul>{/if}
        </div>
      {/if}
      {@const spend = spendOf(roll)}
      {#if spend}
        <div class="says spend">
          <p><strong>{t('roll.spendList', { name: textIn(spend.name, bookLanguage()) })}</strong></p>
          <ul>{#each spend.options as item, i (i)}<li><BookText text={item} /></li>{/each}</ul>
          {#if spend.lostWhen}<p class="muted"><BookText text={spend.lostWhen} /></p>{/if}
        </div>
      {/if}
      {#if edgeText(roll)}<p class="muted">{edgeText(roll)}</p>{/if}
      {#if roll.kind === 'damage' && (roll.sources?.length || roll.weapon)}<p class="muted">{t('damage.with')} {[...(roll.weapon ? [roll.weapon] : []), ...(roll.sources ?? [])].map((s) => textIn(s, bookLanguage())).join(', ')}</p>{/if}
      {#if roll.kind === 'damage' && roll.piercing}<p class="muted">{t('damage.piercingNote', { count: roll.piercing })}</p>{/if}
      {#if character && dealsDamage(roll)}<DamageCard {character} inline />{/if}
      {#if roll.kind === 'stat' && roll.band === 'miss' && xpTrack}
        <button type="button" class="xp" class:done={dice.xpMarked} onclick={markXp}>{dice.xpMarked ? t('dice.xpMarked') : t('dice.markXp')}</button>
      {/if}
    {/if}
  </aside>
{/if}

<style>
  .panel {
    cursor: pointer;
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(3.6rem + env(safe-area-inset-bottom));
    z-index: 20;
    max-height: 50vh;
    overflow-y: auto;
    background: var(--color-card);
    border-top: 2px solid var(--color-accent);
    box-shadow: 0 -4px 16px rgb(0 0 0 / 0.15);
    padding: var(--space-2) var(--space-4) var(--space-3);
  }
  .panel.wide {
    top: 50%;
    bottom: auto;
    left: 50%;
    right: auto;
    transform: translate(-50%, -50%);
    width: min(32rem, calc(100vw - 2rem));
    max-height: 80vh;
    border: 1px solid var(--color-line);
    border-top: 4px solid var(--color-accent);
    border-radius: var(--radius);
    padding: var(--space-3) var(--space-4) var(--space-4);
    box-shadow: 0 8px 32px rgb(0 0 0 / 0.3);
  }
  .panel.placed {
    bottom: auto;
    right: auto;
    transform: none;
    width: min(32rem, calc(100vw - 16px));
    max-height: calc(100vh - 16px);
    border: 1px solid var(--color-line);
    border-top: 4px solid var(--color-accent);
    border-radius: var(--radius);
    box-shadow: 0 8px 32px rgb(0 0 0 / 0.3);
  }
  .shade {
    position: fixed;
    inset: 0;
    z-index: 19;
    border: none;
    padding: 0;
    background: rgb(0 0 0 / 0.2);
    cursor: default;
  }
  .panel.wide .face {
    width: 2.8rem;
    height: 2.8rem;
    font-size: 1.5rem;
  }
  .panel.wide .face.small {
    width: 1.4rem;
    height: 1.4rem;
    font-size: 0.85rem;
  }
  .panel.wide .total {
    font-size: 2rem;
  }
  .top {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .top strong {
    flex: 1;
  }
  button {
    font: inherit;
    cursor: pointer;
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
    font-size: var(--font-size-small);
  }
  .close {
    border: none;
    background: none;
    font-size: 1.4rem;
    color: var(--color-muted);
    line-height: 1;
  }
  .result {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-2) 0;
  }
  .faces {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .face {
    display: inline-grid;
    place-items: center;
    width: 2.2rem;
    height: 2.2rem;
    border: 2px solid var(--color-ink);
    border-radius: 6px;
    font-weight: 700;
    font-size: 1.2rem;
  }
  .face.small {
    width: 1.4rem;
    height: 1.4rem;
    font-size: 0.85rem;
    border-width: 1px;
  }
  .face.extra {
    border-style: dashed;
  }
  .face.dropped {
    opacity: 0.35;
    text-decoration: line-through;
  }
  .mod {
    font-weight: 700;
    color: var(--color-muted);
  }
  .total {
    font-size: 1.6rem;
    font-weight: 700;
  }
  .band {
    font-weight: 700;
    padding: 1px var(--space-2);
    border-radius: var(--radius-small);
    color: var(--color-on-accent);
  }
  /* Piercing: the armor the hit ignores (decided 2026-12-06, the user). */
  .piercing {
    font-weight: 700;
    padding: 1px var(--space-2);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-ink);
  }
  .band.strong {
    background: var(--color-good);
  }
  .band.weak {
    background: var(--color-accent);
  }
  .band.miss {
    background: var(--color-bad);
  }
  .muted {
    color: var(--color-muted);
    font-size: var(--font-size-small);
    margin: 0 0 var(--space-1);
  }
  .says {
    border-left: 3px solid var(--color-accent);
    padding-left: var(--space-2);
    margin: 0 0 var(--space-2);
  }
  .says p {
    margin: 0 0 var(--space-1);
  }
  .says ul {
    margin: 0;
    padding-left: 1.2rem;
  }
  .xp {
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    padding: var(--space-1) var(--space-3);
  }
  .xp.done {
    background: var(--color-paper);
    color: var(--color-muted);
    border-color: var(--color-line);
  }
  .history {
    list-style: none;
    margin: var(--space-2) 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    font-size: var(--font-size-small);
  }
  .history li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    border-bottom: 1px solid var(--color-line);
    padding-bottom: 2px;
  }
  .when {
    color: var(--color-muted);
    min-width: 3rem;
  }
</style>
