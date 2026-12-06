<!--
  A stat block. For a playbook: the six stats in their three pairs, each pair with its debility box
  underneath (INTERFACE.md A3), the scores to assign, damage die and base HP.
  For a follower or monster: its numbers (HP, armor, damage) as printed.
  On a character (step 3.1, DICE.md): tap a stat's number to roll 2d6 + it (a marked debility gives
  disadvantage), tap the damage die to roll it (+1d4 / +1d6 can be added first); the "Next roll"
  switch (disadvantage / normal / advantage) applies to the next roll of either kind.
-->
<script lang="ts">
  import { textIn, type StatKey, type StatsBlock } from '../../core/model'
  import { debilityReference, scoresLeft, statPairs, statReference, timesTicked, valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { dice } from '../dice.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'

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
  const edges = [
    { edge: -1, key: 'dice.disadvantage' },
    { edge: 0, key: 'dice.normal' },
    { edge: 1, key: 'dice.advantage' },
  ] as const
</script>

{#if hasStats}
  <div class="pairs">
    {#each statPairs as pair (pair[0])}
      {@const debility = block.debilities?.find((d) => d.stats.includes(pair[0]))}
      <div class="pair">
        <div class="stats">
          {#each pair as stat (stat)}
            {@const value = score(stat)}
            <div class="stat">
              <span class="stat-name">{stat}</span>
              {#if value === undefined}
                <span class="score empty">–</span>
                {#if !sheet.readonly}
                  <select
                    class="give"
                    aria-label={t('sheet.giveScore', { name: stat })}
                    value=""
                    onchange={(event) => event.currentTarget.value !== '' && setScore(stat, Number(event.currentTarget.value))}
                  >
                    <option value="">{t('sheet.give')}</option>
                    {#each free as option (option)}<option value={option}>{signed(option)}</option>{/each}
                  </select>
                {/if}
              {:else}
                {#if canRoll}
                  <button type="button" class="score roll" class:hindered={debilityOn(stat)} title={t('dice.rollStat', { stat })} aria-label={t('dice.rollStat', { stat })} onclick={() => dice.stat(stat, value, debilityOn(stat))}>{signed(value)}</button>
                {:else}
                  <span class="score">{signed(value)}</span>
                {/if}
                {#if !sheet.readonly}
                  <span class="adjust">
                    <button type="button" aria-label={t('sheet.less', { name: stat })} onclick={() => setScore(stat, value - 1)}>−</button>
                    <button type="button" aria-label={t('sheet.more', { name: stat })} onclick={() => setScore(stat, value + 1)}>+</button>
                    <button type="button" class="clear" aria-label={t('sheet.clearScore', { name: stat })} title={t('sheet.clearScore', { name: stat })} onclick={() => setScore(stat, undefined)}>×</button>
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
  </div>
  {#if canRoll}
    <div class="next" role="group" aria-label={t('dice.next')}>
      <span>{t('dice.next')}</span>
      {#each edges as option (option.edge)}
        <button type="button" class:chosen={dice.next === option.edge} aria-pressed={dice.next === option.edge} onclick={() => (dice.next = option.edge)}>{t(option.key)}</button>
      {/each}
      <button type="button" class="quiet" onclick={() => dice.openHistory()}>{t('dice.history')}</button>
    </div>
    <p class="note">{t('dice.tapHint')}</p>
  {/if}
  {#if block.valuesToAssign}
    <p class="note">{t('sheet.assign')}: {block.valuesToAssign.map(signed).join(', ')}</p>
  {/if}
{/if}

<dl class="facts">
  {#if block.damageDie}
    <div>
      <dt>{t('sheet.damage')}</dt>
      <dd>
        {#if canRoll}
          <button type="button" class="roll die" title={t('dice.rollDamage', { die: block.damageDie })} aria-label={t('dice.rollDamage', { die: block.damageDie })} onclick={() => dice.damage(block.damageDie!)}>{block.damageDie}</button>
          {#each [4, 6] as sides (sides)}
            <button type="button" class="extra" class:chosen={dice.extra.includes(sides)} aria-pressed={dice.extra.includes(sides)} title={t('dice.extraTitle', { sides })} onclick={() => dice.toggleExtra(sides)}>+1d{sides}</button>
          {/each}
        {:else}
          {block.damageDie}
        {/if}
      </dd>
    </div>
  {/if}
  {#if block.baseHp !== undefined}<div><dt>{t('sheet.baseHp')}</dt><dd>{block.baseHp}</dd></div>{/if}
  {#if block.armor !== undefined}<div><dt>{t('sheet.armor')}</dt><dd>{block.armor}</dd></div>{/if}
</dl>
{#if block.damage?.length}
  <ul class="damage">
    {#each block.damage as roll, index (index)}
      <li>
        {#if roll.label}{textIn(roll.label, bookLanguage())}: {/if}<b>{roll.dice}{roll.bonus ? signed(roll.bonus) : ''}</b>
        {#if roll.tags.length || roll.piercing}({[...roll.tags, ...(roll.piercing ? [t('sheet.piercing', { count: roll.piercing })] : [])].join(', ')}){/if}
      </li>
    {/each}
  </ul>
{/if}

<style>
  .pairs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
    margin: var(--space-2) 0;
  }
  .pair {
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
    padding: var(--space-2);
  }
  .stats {
    display: flex;
    justify-content: space-around;
  }
  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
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
  .roll {
    font: inherit;
    font-weight: 700;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
    padding: 0 var(--space-2);
  }
  .score.roll {
    font-size: 1.5rem;
    line-height: 1.2;
  }
  .roll.hindered {
    border-color: var(--color-bad);
    color: var(--color-bad);
  }
  .next {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-small);
  }
  .next button,
  .extra {
    font: inherit;
    font-size: var(--font-size-small);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    padding: 1px var(--space-2);
    cursor: pointer;
  }
  .next button.chosen,
  .extra.chosen {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-card);
  }
  .next .quiet {
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
  }
  .facts dd {
    display: flex;
    gap: var(--space-1);
    align-items: center;
  }
  .score.empty {
    color: var(--color-muted);
  }
  .give {
    font: inherit;
    font-size: var(--font-size-small);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    color: var(--color-accent);
    padding: 0.1rem;
  }
  .adjust {
    display: flex;
    gap: 2px;
  }
  .adjust .clear {
    color: var(--color-muted);
  }
  .adjust button {
    width: 1.6rem;
    height: 1.6rem;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    color: var(--color-accent);
    cursor: pointer;
    padding: 0;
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
  @media (max-width: 420px) {
    .adjust button {
      width: 1.4rem;
    }
  }
</style>
