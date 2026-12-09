<!--
  The season on the steading (step 9.8): "Now: Summer", the Seasons change button (the flow,
  SeasonsDialog), and the reminders it left: gains to play out (their book text), winter consequences,
  and the winter's second meal ("another 1d4+Population Surplus before winter ends") with its own roll.
  Each reminder can be dismissed (×).
-->
<script lang="ts">
  import { getEntry } from '../../../content/library'
  import { fairRandom, rollDie } from '../../../core/dice'
  import { eatAgain, pickWinterConsequence, winterDie, winterPicks, type SeasonNote, type WinterPick } from '../../../core/seasons'
  import { t } from '../../../texts/texts'
  import BookText from '../../blocks/BookText.svelte'
  import RailCard from '../../blocks/RailCard.svelte'
  import { steadings } from '../../steadings.svelte'
  import SeasonsDialog from './SeasonsDialog.svelte'

  let { campaignId }: { campaignId: string } = $props()
  const s = $derived(steadings.current[campaignId])
  const move = getEntry('move/seasons-change')
  let open = $state(false)
  const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`)
  /** The second meal's numbers, shown until dismissed (a pick, when short, stays as a reminder). */
  let meal: { dice: number; eaten: number; short: boolean } | undefined = $state()

  const blockText = (id: string) => {
    const block = move?.blocks.find((b) => b.id === id)
    return block && 'text' in block && block.text ? block.text : undefined
  }
  const noteText = (note: SeasonNote) =>
    note.kind === 'winter-more' || note.kind === 'winter-pick' ? undefined : (winterPicks as string[]).includes(note.kind) ? blockText(`text-${10 + winterPicks.indexOf(note.kind as WinterPick)}`) : blockText(`gain-${note.kind}`)
  const dismiss = (id: string) => s && steadings.change(campaignId, { ...s, seasonNotes: (s.seasonNotes ?? []).filter((n) => n.id !== id) })

  function eat(note: SeasonNote) {
    if (!s) return
    const die = winterDie(s.size)
    const dice = Array.from({ length: die.count }, () => rollDie(die.sides, fairRandom)).reduce((a, b) => a + b, 0)
    const result = eatAgain(s, dice, note.id)
    steadings.change(campaignId, result.steading)
    meal = { dice, eaten: result.eaten, short: result.short }
  }
  function pick(note: SeasonNote, choice: WinterPick) {
    if (!s) return
    steadings.change(campaignId, pickWinterConsequence(s, note.id, choice))
    meal = undefined
  }
</script>

{#if s}
  <div class="season-card">
    <RailCard noteKey={'steading:season'}>
      <div class="head">
        <h3>{t('seasons.cardTitle')}</h3>
        <span class="now">{t('seasons.now', { season: s.season ? t(`seasons.${s.season}`) : t('seasons.none') })}</span>
        <button type="button" class="change" onclick={() => (open = true)}>🍂 {t('seasons.button')}</button>
      </div>
      {#if s.seasonNotes?.length || meal}
        <ul class="notes">
          {#each s.seasonNotes ?? [] as note (note.id)}
            {@const text = noteText(note)}
            <li>
              <span class="what">
                <span><strong>{t(`seasons.note.${note.kind}`)}</strong> <span class="hint">· {t(`seasons.${note.season}`)}</span></span>
                {#if note.kind === 'winter-more'}
                  <span class="hint">{t('seasons.winterMoreNote', { dice: `${winterDie(s.size).count}${t('seasons.d')}${winterDie(s.size).sides}`, population: signed(s.stats.population) })}</span>
                  <button type="button" class="compact" onclick={() => eat(note)}>🎲 {t('seasons.eatNow')}</button>
                {:else if note.kind === 'winter-pick'}
                  <span class="hint">{t('seasons.pickNow')}</span>
                  <ul class="notes">
                    {#each winterPicks as choice, i (choice)}
                      {@const pickText = blockText(`text-${10 + i}`)}
                      <li><button type="button" class="compact" onclick={() => pick(note, choice)}>{t('seasons.pick')}</button> {#if pickText}<span><BookText text={pickText} /></span>{/if}</li>
                    {/each}
                  </ul>
                {:else if text}
                  <span class="hint"><BookText {text} /></span>
                {/if}
              </span>
              <button type="button" class="quiet compact" aria-label={t('seasons.dismiss')} title={t('seasons.dismiss')} onclick={() => dismiss(note.id)}>×</button>
            </li>
          {/each}
        </ul>
        {#if meal}
          <div class="meal" class:bad={meal.short} role="status">
            <p>{t('seasons.ateAgain', { dice: meal.dice, population: signed(s.stats.population), eaten: meal.eaten })} {meal.short ? t('seasons.shortAgain') : ''}</p>
            <button type="button" class="quiet compact" onclick={() => (meal = undefined)}>{t('common.done')}</button>
          </div>
        {/if}
      {/if}
    </RailCard>
  </div>
  <SeasonsDialog {campaignId} bind:open />
{/if}

<style>
  /* The app's own look, not the browser's grey (as on the steading screen): outlined in the accent. */
  button {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  button.quiet {
    padding: var(--space-1) var(--space-2);
  }
  button:hover:not(:disabled) {
    background: var(--color-tile);
  }
  button:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 1px;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2);
  }
  .head h3 {
    margin: 0;
  }
  .now {
    font-weight: 600;
  }
  .change {
    margin-left: auto;
  }
  .notes {
    list-style: none;
    margin: var(--space-2) 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .notes li {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
  }
  .what {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    align-items: flex-start;
  }
  .hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .meal {
    margin-top: var(--space-2);
    padding: var(--space-1) var(--space-2);
    border-left: 3px solid var(--color-accent);
    background: var(--color-paper);
  }
  .meal.bad {
    border-color: var(--color-bad);
  }
  .meal p {
    margin: 0 0 var(--space-1);
  }
</style>
