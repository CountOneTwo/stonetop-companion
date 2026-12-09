<!--
  A stat block. For a playbook: the six stats in their three pairs, each pair with its debility box
  underneath (INTERFACE.md A3), the scores to assign, damage die and base HP.
  For a follower or monster: its numbers (HP, armor, damage) as printed.
  On a character (step 3.1, DICE.md): tap a stat's number to roll 2d6 + it (a marked debility gives
  disadvantage); advantage is asked before each roll (RollAskDialog). A score can be cleared (×) and
  picked again; it is raised only by Improved/Superior Stat (decided 2026-12-06: no free − / +).
-->
<script lang="ts">
  import { textIn, type StatKey, type StatsBlock } from '../../core/model'
  import { debilityReference, scoresLeft, statPairs, statReference, timesTicked, valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { dice } from '../dice.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'
  import RuleWarnings from './RuleWarnings.svelte'
  import { statWarnings } from '../../core/ruleChecks'
  import { germanTag } from '../../core/customItems'

  let { block, entryId, prefix = '' }: { block: StatsBlock; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const hasStats = $derived(block.valuesToAssign !== undefined || block.debilities !== undefined)

  /** A stat starts empty until a score is given (the book: "Assign these scores"). */
  function score(stat: StatKey): number | undefined {
    const value = sheet.values[statReference(reference, stat)]
    return typeof value === 'number' ? value : undefined
  }
  function setScore(stat: StatKey, to: number | undefined) {
    sheet.set(statReference(reference, stat), to === undefined ? undefined : Math.max(-3, Math.min(3, to)))
  }
  const allStats = statPairs.flat()
  const free = $derived(scoresLeft(block.valuesToAssign, allStats.map(score)))
  const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`)
  /** Rolling is for a character's own playbook, not a book page to look at. */
  const canRoll = $derived(!sheet.readonly && !!sheet.playbookId && entryId === sheet.playbookId && !prefix)
  function debilityOn(stat: StatKey): boolean {
    const debility = block.debilities?.find((d) => d.stats.includes(stat))
    return !!debility && timesTicked(sheet.values[debilityReference(reference, debility.id)]) > 0
  }
  /** Stats that can't come from the playbook's scores (step 4.1). */
  const warnings = $derived.by(() => {
    const playbook = canRoll ? sheet.entry(entryId) : undefined
    return playbook ? statWarnings(playbook, sheet.values, sheet.entry) : []
  })
</script>

{#if hasStats}
  <div class="pairs-box"><div class="pairs">
    {#each statPairs as pair (pair[0])}
      {@const debility = block.debilities?.find((d) => d.stats.includes(pair[0]))}
      <div class="pair" class:hindered={debility && timesTicked(sheet.values[debilityReference(reference, debility.id)]) > 0}>
        <div class="stats">
          {#each pair as stat (stat)}
            {@const value = score(stat)}
            <div class="stat" class:rollable={canRoll && value !== undefined}>
              {#if canRoll && value !== undefined}
                <!-- The whole half of the pair is the roll button (decided 2026-12-06, the user). -->
                <button type="button" class="stat-roll" class:hindered={debilityOn(stat)} title={t('dice.rollStat', { stat })} aria-label={t('dice.rollStat', { stat })} onclick={() => dice.stat(stat, value, debilityOn(stat))}>
                  <span class="stat-name">{stat}</span>
                  <span class="score">{signed(value)}</span>
                </button>
                <button type="button" class="clear corner compact" aria-label={t('sheet.clearScore', { name: stat })} title={t('sheet.clearScore', { name: stat })} onclick={() => setScore(stat, undefined)}>×</button>
              {:else}
              <span class="stat-name">{stat}</span>
              {#if value === undefined}
                <span class="score empty">–</span>
                {#if !sheet.readonly}
                  <select
                    class="give compact"
                    aria-label={t('sheet.giveScore', { name: stat })}
                    value=""
                    onchange={(event) => event.currentTarget.value !== '' && setScore(stat, Number(event.currentTarget.value))}
                  >
                    <option value="">{t('sheet.give')}</option>
                    {#each free as option (option)}<option value={option}>{signed(option)}</option>{/each}
                  </select>
                {/if}
              {:else}
                <span class="scorebox">
                <span class="score">{signed(value)}</span>
                {#if !sheet.readonly}
                  <button type="button" class="clear" aria-label={t('sheet.clearScore', { name: stat })} title={t('sheet.clearScore', { name: stat })} onclick={() => setScore(stat, undefined)}>×</button>
                {/if}
                </span>
              {/if}
              {/if}
            </div>
          {/each}
        </div>
        {#if debility}
          {@const debilityAt = debilityReference(reference, debility.id)}
          <div class="debility">
            <Tick
              checked={timesTicked(sheet.values[debilityAt]) > 0}
              disabled={sheet.readonly}
              label={textIn(debility.label, bookLanguage())}
              onclick={() => sheet.set(debilityAt, timesTicked(sheet.values[debilityAt]) === 0)}
            />
            {textIn(debility.label, bookLanguage())}
          </div>
        {/if}
      </div>
    {/each}
  </div></div>
  <RuleWarnings {warnings} />
  <!-- No hint lines on a character (decided 2026-12-06, the user: the buttons say it themselves);
       the roll history opens from the result card. A book page keeps the scores to assign. -->
  {#if block.valuesToAssign && sheet.readonly}
    <p class="note">{t('sheet.assign')}: {block.valuesToAssign.map(signed).join(', ')}</p>
  {/if}
{/if}

{#if block.damageDie || block.baseHp !== undefined || block.armor !== undefined}
<dl class="facts">
  {#if block.damageDie}
    <div>
      <dt>{t('sheet.damage')}</dt>
      <dd>
        {block.damageDie}
      </dd>
    </div>
  {/if}
  {#if block.baseHp !== undefined}<div><dt>{t('sheet.baseHp')}</dt><dd>{block.baseHp}</dd></div>{/if}
  {#if block.armor !== undefined}<div><dt>{t('sheet.armor')}</dt><dd>{block.armor}</dd></div>{/if}
</dl>
{/if}
{#if block.damage?.length}
  <ul class="damage">
    {#each block.damage as roll, index (index)}
      <li>
        {#if roll.label}{textIn(roll.label, bookLanguage())}: {/if}<b>{roll.dice}{roll.bonus ? signed(roll.bonus) : ''}</b>
        {#if roll.tags.length || roll.piercing}({[...roll.tags.map((tag) => (bookLanguage() === 'de' ? germanTag(tag) : tag)), ...(roll.piercing ? [t('sheet.piercing', { count: roll.piercing })] : [])].join(', ')}){/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .pairs-box {
    container: statpairs / inline-size;
  }
  /* A narrow column (several columns on a PC, step 8.5f): one pair per row, so names and debilities fit. */
  @container statpairs (max-width: 18rem) {
    .pairs {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  /* A phone (three pairs across about 22rem): less padding, so “Wählen” and “geschwächt” fit. */
  @container statpairs (min-width: 18.01rem) and (max-width: 25rem) {
    .pair {
      padding: var(--space-2) var(--space-1);
    }
    .stats {
      gap: 2px;
    }
    /* The tick keeps its 44px touch area, overlapping the padding, so the label fits beside it. */
    .debility :global(.tick) {
      margin: 0 -8px 0 -12px;
    }
  }
  .pairs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
    margin: var(--space-2) 0;
  }
  .pair {
    border: var(--tile-border, 1px solid var(--color-line));
    border-radius: var(--radius);
    background: var(--tile-bg, var(--color-card));
    padding: var(--space-2);
  }
  /* A marked debility colours its whole pair (decided 2026-12-06, the user: it was easy to miss). */
  .pair.hindered {
    border: 2px solid var(--color-bad);
    background: color-mix(in srgb, var(--color-bad) 14%, var(--tile-bg, var(--color-card)));
  }
  .pair.hindered .debility {
    color: var(--color-bad);
    font-weight: 700;
    border-top-color: color-mix(in srgb, var(--color-bad) 40%, transparent);
  }
  .stats {
    display: flex;
    justify-content: space-around;
    gap: var(--space-1);
  }
  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex: 1;
    min-width: 0;
  }
  .stat.rollable {
    position: relative;
    align-self: stretch;
  }
  .stat-roll {
    font: inherit;
    width: 100%;
    flex: 1;
    min-height: 4.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--tile-inner, var(--color-paper));
    color: var(--color-accent);
    cursor: pointer;
    padding: var(--space-1);
  }
  .stat-roll:active {
    transform: scale(0.97);
  }
  .stat-roll.hindered {
    border-color: var(--color-bad);
    color: var(--color-bad);
  }
  .stat-roll .score {
    color: inherit;
  }
  .clear.corner {
    top: 3px;
    right: 3px;
  }
  /* The × sits in its own row above the stat's name, so it never covers it ("ST×", step 10.3). */
  .stat.rollable:has(.clear.corner) .stat-roll {
    padding-top: 1.35rem;
  }
  .stat-name {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    font-weight: 700;
  }
  .score {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--color-accent);
    line-height: 1.2;
  }
  /* The score with its small × in the corner (decided 2026-12-06: not a row of buttons under it). */
  .scorebox {
    position: relative;
    display: inline-flex;
    margin-top: 2px;
  }
  .clear {
    position: absolute;
    top: -0.45rem;
    right: -0.7rem;
    width: 1.15rem;
    height: 1.15rem;
    padding: 0;
    border: 1px solid var(--color-line);
    border-radius: 50%;
    background: var(--tile-inner, var(--color-paper));
    color: var(--color-muted);
    font-size: 0.75rem;
    line-height: 1;
    cursor: pointer;
    opacity: 0.7;
  }
  .clear:hover,
  .clear:focus-visible {
    opacity: 1;
  }
  .facts dd {
    display: flex;
    gap: var(--space-1);
    align-items: center;
  }
  .score.empty {
    color: var(--color-muted);
  }
  /* No browser arrow (it took half the width and cut “Give”/“Wählen” to “Wä” on a phone, 2026-12-08):
     the whole box is the menu, its text centred. */
  .give {
    width: 100%;
    max-width: 4.5rem;
    appearance: none;
    text-align: center;
    text-align-last: center;
    cursor: pointer;
    font: inherit;
    font-size: var(--font-size-small);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--tile-inner, var(--color-paper));
    color: var(--color-accent);
    padding: 0.1rem 0;
  }
  .debility {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: var(--font-size-small);
    border-top: 1px solid var(--color-line);
    margin-top: var(--space-1);
  }
  .note {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: 0;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    margin: var(--space-2) 0;
  }
  .facts div {
    display: flex;
    gap: var(--space-1);
  }
  dt {
    color: var(--color-muted);
  }
  dd {
    margin: 0;
    font-weight: 700;
  }
  .damage {
    margin: 0;
    padding-left: var(--space-4);
  }
</style>
