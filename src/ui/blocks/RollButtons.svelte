<!--
  Rolling from a move (step 3.3, INTERFACE.md A3): under a move's text, one button per stat it can be
  rolled with ("🎲 +DEX +2"), drawn red when a debility hinders it, greyed out while the stat has no
  score. "No stat" where the move allows it. A roll with a steading's stat (Muster: +Fortunes) has a
  number to set until the steading is tracked (phase 4). The result panel shows the band's text.
  Only on a character, never on a book page to look at.
-->
<script lang="ts">
  import type { RollBlock, StatKey } from '../../core/model'
  import { characterStat, rollOptions } from '../../core/moveRolls'
  import { t } from '../../texts/texts'
  import { dice } from '../dice.svelte'
  import { useSheet } from './sheetContext'

  let { block, entryId }: { block: RollBlock; entryId: string } = $props()
  const sheet = useSheet()
  const playbook = $derived(sheet.playbookId ? sheet.entry(sheet.playbookId) : undefined)
  const signed = (value: number) => (value >= 0 ? `+${value}` : `${value}`)
  const move = $derived({ entryId, rollId: block.id })
  let steading = $state(0)

  function roll(stat: StatKey | undefined) {
    if (!stat) return dice.stat('', 0, false, move)
    const { score, debility } = characterStat(playbook, sheet.values, stat)
    if (score !== undefined) dice.stat(stat, score, debility, move)
  }
</script>

{#if !sheet.readonly && playbook}
  <div class="rolls">
    {#if block.steadingStat}
      <label class="steading">
        {t('roll.steading', { stat: t(`roll.steadingStat.${block.steadingStat}`) })}
        <select bind:value={steading} aria-label={t(`roll.steadingStat.${block.steadingStat}`)}>
          {#each [-3, -2, -1, 0, 1, 2, 3] as n (n)}<option value={n}>{signed(n)}</option>{/each}
        </select>
      </label>
      <button type="button" onclick={() => dice.stat(t(`roll.steadingStat.${block.steadingStat}`), steading, false, move)}>🎲 {t('roll.roll')}</button>
    {:else}
      {#each rollOptions(block) as stat (stat ?? 'none')}
        {@const value = stat ? characterStat(playbook, sheet.values, stat) : { score: 0, debility: false }}
        <button
          type="button"
          class:hindered={value.debility}
          disabled={value.score === undefined}
          title={value.score === undefined ? t('roll.noScore', { stat: stat ?? '' }) : value.debility ? t('roll.hindered') : t('dice.rollStat', { stat: stat ?? '2d6' })}
          onclick={() => roll(stat)}
        >
          🎲 {stat ? `+${stat}` : t('roll.noStat')}{#if stat && value.score !== undefined}<span class="value">{signed(value.score)}</span>{/if}
        </button>
      {/each}
    {/if}
  </div>
{/if}

<style>
  .rolls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
    margin: var(--space-1) 0 var(--space-2);
  }
  button {
    font: inherit;
    font-size: var(--font-size-small);
    font-weight: 600;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  button:hover:not(:disabled) {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  button:disabled {
    border-color: var(--color-line);
    color: var(--color-muted);
    cursor: default;
  }
  button.hindered {
    border-color: var(--color-bad);
    color: var(--color-bad);
  }
  .value {
    margin-left: 0.35em;
    font-weight: 700;
  }
  .steading {
    font-size: var(--font-size-small);
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  select {
    font: inherit;
  }
</style>
