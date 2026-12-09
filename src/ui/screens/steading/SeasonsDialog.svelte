<!--
  Seasons Change (step 9.8, decided 2026-12-08, OQ 97 a, 98 d): the homefront move step by step, for the
  steading of a campaign (this device's copy). Opened from the steading screen and from the move's card.
  1. The season (the next one suggested; "Now: Summer"), with the book's text for it.
  2. Winter: the harvest's 1d4 (unless counted already), then what the winter eats (1d4+Population, by
     size); if short, Fortunes −1 for the roll and 1 of 4 consequences.
  3. The +Fortunes roll; 4. the seasonal gains it gives; 5. summer's 1d4−1 Surplus.
  6. One summary, each line can be unticked; Apply changes the steading. Dice can be rolled here (🎲)
     or typed in from real dice.
-->
<script lang="ts">
  import { getEntry } from '../../../content/library'
  import { bandOf, fairRandom, rollDie, type Band } from '../../../core/dice'
  import { textIn, type Block } from '../../../core/model'
  import {
    applySeasonChanges,
    fortunesToRoll,
    gainIds,
    gainsFor,
    nextSeason,
    seasonBlocks,
    seasonChanges,
    seasons,
    winterDie,
    winterMeal,
    winterPicks,
    type GainId,
    type Season,
    type SeasonChange,
    type SeasonOutcome,
    type WinterPick,
  } from '../../../core/seasons'
  import { newLineId } from '../../../core/steading'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import BlockList from '../../blocks/BlockList.svelte'
  import BookText from '../../blocks/BookText.svelte'
  import Tick from '../../blocks/Tick.svelte'
  import { steadings } from '../../steadings.svelte'

  let { campaignId, open = $bindable(false) }: { campaignId: string; open?: boolean } = $props()
  let dialog: HTMLDialogElement | undefined = $state()
  const s = $derived(steadings.current[campaignId])
  const move = getEntry('move/seasons-change')
  const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`)
  const lang = $derived(bookLanguage())
  /** "1d4" as the language shows dice (German: 1W4). */
  const diceName = (text: string) => (lang === 'de' ? text.replace(/(\d)d(\d)/g, '$1W$2') : text)

  let season = $state<Season>('spring')
  let harvestCounted = $state(false)
  let harvest: number | undefined = $state()
  let eaten: number | undefined = $state()
  let winterPick: WinterPick | undefined = $state()
  let fortunesDice: number | undefined = $state()
  let gains: GainId[] = $state([])
  let summerDie: number | undefined = $state()
  let unticked: string[] = $state([])
  let lines: SeasonChange[] = $state([])

  function reset() {
    season = nextSeason(s?.season)
    harvestCounted = false
    harvest = eaten = fortunesDice = summerDie = undefined
    winterPick = undefined
    gains = []
    unticked = []
  }

  $effect(() => {
    if (!dialog) return
    if (open && !dialog.open) {
      reset()
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  })

  const blocksOf = (ids: string[]): Block[] => (move ? move.blocks.filter((b) => ids.includes(b.id)) : [])
  const blockText = (id: string) => {
    const block = move?.blocks.find((b) => b.id === id)
    return block && 'text' in block && block.text ? block.text : { en: id }
  }

  const die = $derived(s ? winterDie(s.size) : { count: 1, sides: 4 })
  const outcome: SeasonOutcome = $derived({
    season,
    ...(season === 'winter' && !harvestCounted && harvest !== undefined ? { harvest } : {}),
    ...(season === 'winter' && eaten !== undefined ? { eaten } : {}),
    ...(winterPick ? { winterPick } : {}),
    ...(fortunesDice !== undefined && s ? { band: bandOf(fortunesDice + fortunesToRoll(s, { season, eaten, harvest: harvestCounted ? undefined : harvest, gains: [] })) } : {}),
    gains,
    ...(season === 'summer' && summerDie !== undefined ? { summerDie } : {}),
  })
  const meal = $derived(s ? winterMeal(s, outcome) : undefined)
  const rollWith = $derived(s ? fortunesToRoll(s, outcome) : 0)
  const band: Band | undefined = $derived(outcome.band)
  const gainCount = $derived(gainsFor(season, band))

  // Each step is open once the one before it is answered.
  const winterReady = $derived(season !== 'winter' || ((harvestCounted || harvest !== undefined) && eaten !== undefined && (!meal?.short || !!winterPick)))
  const rollReady = $derived(winterReady && band !== undefined)
  const gainsReady = $derived(rollReady && gains.length === Math.min(gainCount, gainIds.length))
  const summerReady = $derived(gainsReady && (season !== 'summer' || summerDie !== undefined))

  $effect(() => {
    // Gains above what the roll gives are dropped (the roll was changed).
    if (gains.length > gainCount) gains = gains.slice(0, gainCount)
  })
  $effect(() => {
    if (summerReady && s) lines = seasonChanges(s, outcome)
  })

  const roll = (count: number, sides: number) => Array.from({ length: count }, () => rollDie(sides, fairRandom)).reduce((a, b) => a + b, 0)
  const toggleGain = (gain: GainId) => (gains = gains.includes(gain) ? gains.filter((g) => g !== gain) : gains.length < gainCount ? [...gains, gain] : gains)
  const seasonName = (x: Season | undefined) => (x ? t(`seasons.${x}`) : t('seasons.none'))
  const gainEffect = (gain: GainId) => (gain === 'population-boom' ? t('seasons.appliesPopulation') : gain === 'unexpected-bounty' ? t('seasons.appliesSurplus') : t('seasons.reminder'))

  function lineLabel(line: SeasonChange): string {
    switch (line.id) {
      case 'surplus':
        return t('seasons.lineSurplus', { from: line.from, to: line.to, parts: line.parts.map((p) => t(`seasons.part.${p.key}`, { by: signed(p.by) })).join(', ') })
      case 'fortunes':
        return t('seasons.lineFortunes', { from: signed(line.from), to: signed(line.to) })
      case 'population':
        return t('seasons.linePopulation', { from: signed(line.from), to: signed(line.to), parts: line.parts.map((p) => t(`seasons.part.${p.key}`, { by: signed(p.by) })).join(', ') })
      case 'season':
        return t('seasons.lineSeason', { from: seasonName(line.from), to: seasonName(line.to) })
      case 'clear-notes':
        return t('seasons.lineClear', { count: line.count })
      default:
        return t('seasons.lineNote', { note: noteName(line.note.kind) })
    }
  }
  const noteName = (kind: string) => t(`seasons.note.${kind}`)

  function applyAll() {
    if (!s) return
    steadings.change(campaignId, applySeasonChanges(s, lines, new Set(lines.map((l) => l.id).filter((id) => !unticked.includes(id))), newLineId))
    open = false
  }
  const toggleLine = (id: string) => (unticked = unticked.includes(id) ? unticked.filter((x) => x !== id) : [...unticked, id])
</script>

{#snippet dieInput(label: string, value: number | undefined, set: (v: number | undefined) => void, count: number, sides: number)}
  <span class="die">
    <label>
      <span>{diceName(label)}</span>
      <input type="number" min={count} max={count * sides} value={value ?? ''} oninput={(e) => set(e.currentTarget.value === '' ? undefined : Math.max(count, Math.min(count * sides, Number(e.currentTarget.value))))} />
    </label>
    <button type="button" title={t('seasons.rollHere')} aria-label={t('seasons.rollHere')} onclick={() => set(roll(count, sides))}>🎲</button>
  </span>
{/snippet}

<dialog bind:this={dialog} class="seasons" aria-label={t('seasons.title')} onclose={() => (open = false)}>
  {#if s && move}
    <h2>{t('seasons.title')}</h2>
    <p class="now">{t('seasons.now', { season: seasonName(s.season) })}</p>

    <section>
      <h3>1. {t('seasons.which')}</h3>
      <div class="chips" role="radiogroup" aria-label={t('seasons.which')}>
        {#each seasons as x (x)}
          <button type="button" class="chip" class:on={season === x} role="radio" aria-checked={season === x} onclick={() => { season = x; winterPick = undefined; gains = [] }}>
            {seasonName(x)}{#if x === nextSeason(s.season)} · {t('seasons.next')}{/if}
          </button>
        {/each}
      </div>
      <div class="book"><BlockList blocks={blocksOf(seasonBlocks[season])} entryId={move.id} /></div>
    </section>

    {#if season === 'winter'}
      <section>
        <h3>2. {t('seasons.harvest')}</h3>
        <div class="book small"><BookText text={blockText('text-8')} /></div>
        <div class="row">
          <span class="tick-row"><Tick checked={harvestCounted} label={t('seasons.harvestCounted')} onclick={() => (harvestCounted = !harvestCounted)} /> {t('seasons.harvestCounted')}</span>
          {#if !harvestCounted}{@render dieInput('1d4', harvest, (v) => (harvest = v), 1, 4)}{/if}
        </div>
        <h3>{t('seasons.eats')}</h3>
        <div class="row">
          {@render dieInput(`${die.count}d${die.sides}`, eaten, (v) => { eaten = v; winterPick = undefined }, die.count, die.sides)}
          {#if die.sides !== 4}<span class="hint">{t(die.sides === 2 ? 'seasons.hamlet' : 'seasons.town')}</span>{/if}
        </div>
        {#if meal}
          <p class="result" class:bad={meal.short}>
            {t('seasons.eaten', { dice: eaten ?? 0, population: signed(s.stats.population), eaten: meal.eaten, surplus: meal.before })}
            {#if meal.short}<br />{t('seasons.short')}{/if}
          </p>
          {#if meal.short}
            <ul class="picks">
              {#each winterPicks as pick, i (pick)}
                <li class="tick-row">
                  <Tick checked={winterPick === pick} label={textIn(blockText(`text-${10 + i}`), lang)} onclick={() => (winterPick = winterPick === pick ? undefined : pick)} />
                  <span><BookText text={blockText(`text-${10 + i}`)} /> <span class="hint">({pick === 'population' ? t('seasons.applies') : t('seasons.reminder')})</span></span>
                </li>
              {/each}
            </ul>
          {/if}
        {/if}
      </section>
    {/if}

    {#if winterReady}
      <section>
        <h3>{season === 'winter' ? 3 : 2}. {t('seasons.roll', { fortunes: signed(rollWith) })}</h3>
        <div class="row">
          {@render dieInput('2d6', fortunesDice, (v) => (fortunesDice = v), 2, 6)}
          {#if fortunesDice !== undefined && band}
            <span class="result" class:bad={band === 'miss'} class:good={band === 'strong'}>
              {t('seasons.total', { dice: fortunesDice, fortunes: signed(rollWith), total: fortunesDice + rollWith })} → {t(`seasons.band.${band}`)}
            </span>
          {/if}
        </div>
        {#if meal?.short}<p class="hint">{t('seasons.rollShort')}</p>{/if}
        {#if band && season !== 'winter' && band !== 'strong'}<p class="hint">{t('seasons.threat')}</p>{/if}
        {#if band && season === 'winter' && band !== 'strong'}<p class="hint">{t('seasons.winterMore')}</p>{/if}
      </section>
    {/if}

    {#if rollReady && gainCount > 0}
      <section>
        <h3>{season === 'winter' ? 4 : 3}. {t('seasons.gains', { count: gainCount })} <span class="count" class:done={gains.length === gainCount}>{gains.length}/{gainCount}</span></h3>
        <ul class="picks">
          {#each gainIds as gain (gain)}
            {@const on = gains.includes(gain)}
            {#if on || gains.length < gainCount}
              <li class="tick-row">
                <Tick checked={on} label={textIn(blockText(`gain-${gain}`), lang)} onclick={() => toggleGain(gain)} />
                <span><BookText text={blockText(`gain-${gain}`)} /> <span class="hint">({gainEffect(gain)})</span></span>
              </li>
            {/if}
          {/each}
        </ul>
      </section>
    {/if}

    {#if gainsReady && season === 'summer'}
      <section>
        <h3>{gainCount > 0 ? 4 : 3}. {t('seasons.summerSurplus')}</h3>
        <div class="row">
          {@render dieInput('1d4', summerDie, (v) => (summerDie = v), 1, 4)}
          {#if summerDie !== undefined}<span class="result">{t('seasons.summerResult', { dice: summerDie, surplus: Math.max(0, summerDie - 1) })}</span>{/if}
        </div>
      </section>
    {/if}

    {#if summerReady}
      <section class="summary">
        <h3>{t('seasons.summary')}</h3>
        {#if lines.length}
          <ul class="picks">
            {#each lines as line (line.id)}
              <li class="tick-row"><Tick checked={!unticked.includes(line.id)} label={lineLabel(line)} onclick={() => toggleLine(line.id)} /> <span>{lineLabel(line)}</span></li>
            {/each}
          </ul>
        {:else}
          <p class="hint">{t('seasons.nothing')}</p>
        {/if}
        <p class="hint">{t('seasons.story')}</p>
      </section>
    {/if}

    <div class="buttons">
      <button type="button" onclick={() => (open = false)}>{t('common.cancel')}</button>
      <button type="button" class="main" disabled={!summerReady || lines.every((l) => unticked.includes(l.id))} onclick={applyAll}>{t('seasons.apply')}</button>
    </div>
  {/if}
</dialog>

<style>
  .seasons {
    border: none;
    border-radius: var(--radius);
    padding: var(--space-4);
    width: min(40rem, calc(100vw - 1rem));
    max-height: calc(100vh - 2rem);
    background: var(--color-paper);
    color: var(--color-ink);
  }
  .seasons::backdrop {
    background: var(--color-backdrop);
  }
  h2 {
    margin: 0 0 var(--space-1);
    font-size: var(--font-size-large);
  }
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h3 {
    color: var(--color-ink);
    margin: var(--space-3) 0 var(--space-1);
    font-size: var(--font-size-normal);
  }
  .now {
    margin: 0;
    font-weight: 600;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin-bottom: var(--space-2);
  }
  .book {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    padding: var(--space-1) var(--space-3);
    font-size: var(--font-size-small);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-1) 0;
  }
  .die {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .die label {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-weight: 600;
  }
  .die input {
    width: 4rem;
  }
  .tick-row {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
  }
  .picks {
    list-style: none;
    margin: var(--space-1) 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .result {
    padding: var(--space-1) var(--space-2);
    border-left: 3px solid var(--color-accent);
    background: var(--color-card);
  }
  .result.bad {
    border-color: var(--color-bad);
  }
  .result.good {
    border-color: var(--color-good);
  }
  .hint,
  .small {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .count {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .count.done {
    color: var(--color-good);
  }
  .summary {
    border-top: 1px solid var(--color-line);
    margin-top: var(--space-3);
  }
  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-3);
  }
  /* The app's own look, not the browser's grey (as on the steading screen): outlined in the accent. */
  button,
  .chip {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  button:hover:not(:disabled) {
    background: var(--color-tile);
  }
  button:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 1px;
  }
  input[type='number'] {
    font: inherit;
    color: var(--color-ink);
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    padding: var(--space-1) var(--space-2);
  }
  .chip {
    color: var(--color-ink);
    border-color: var(--color-line);
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-2);
  }
  .chip.on,
  .buttons .main {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .buttons .main {
    font-weight: 700;
  }
  .buttons .main:disabled {
    opacity: 0.5;
  }
</style>
