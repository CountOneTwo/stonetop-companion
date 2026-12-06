<!--
  A stat block. For a playbook: the six stats in their three pairs, each pair with its debility box
  underneath (INTERFACE.md A3), the scores to assign, damage die and base HP.
  For a follower or monster: its numbers (HP, armor, damage) as printed.
  Rolling from a stat comes in step 3.1.
-->
<script lang="ts">
  import { textIn, type StatKey, type StatsBlock } from '../../core/model'
  import { debilityReference, scoresLeft, statPairs, statReference, timesTicked, valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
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
                <span class="score">{signed(value)}</span>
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
  {#if block.valuesToAssign}
    <p class="note">{t('sheet.assign')}: {block.valuesToAssign.map(signed).join(', ')}</p>
  {/if}
{/if}

<dl class="facts">
  {#if block.damageDie}<div><dt>{t('sheet.damage')}</dt><dd>{block.damageDie}</dd></div>{/if}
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
