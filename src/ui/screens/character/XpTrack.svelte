<!--
  XP as a row of boxes toward the next level (INTERFACE.md A2, Sheet): 6 + 2 × level boxes, a +1 button.
  XP can go past the boxes; once it reaches them, a note says levelling up is possible (step 4.3 does it).
-->
<script lang="ts">
  import type { Entry, TrackBlock } from '../../../core/model'
  import { trackValue, valueReference, xpNeeded } from '../../../core/sheet'
  import { t } from '../../../texts/texts'
  import { useSheet } from '../../blocks/sheetContext'
  import Tick from '../../blocks/Tick.svelte'

  let { playbook }: { playbook: Entry } = $props()
  const sheet = useSheet()
  const trackOf = (id: string) => playbook.blocks.find((b): b is TrackBlock => b.type === 'track' && b.id === id)
  const xpBlock = $derived(trackOf('xp'))
  const levelBlock = $derived(trackOf('level'))
  const xpAt = $derived(valueReference(playbook.id, 'xp'))
  const xp = $derived(xpBlock ? trackValue(sheet.values[xpAt], xpBlock) : 0)
  const level = $derived(levelBlock ? trackValue(sheet.values[valueReference(playbook.id, 'level')], levelBlock) : 1)
  const needed = $derived(xpNeeded(level))
</script>

{#if xpBlock}
  <div class="xp">
    <span class="label">XP</span>
    <span class="boxes">
      {#each { length: Math.max(needed, xp) } as _, index (index)}
        <Tick checked={xp > index} disabled={sheet.readonly} label={`XP ${index + 1}`} onclick={() => sheet.set(xpAt, xp === index + 1 ? index : index + 1)} />
      {/each}
    </span>
    <span class="count">{xp}/{needed}</span>
    <button type="button" disabled={sheet.readonly} onclick={() => sheet.set(xpAt, xp + 1)}>+1 XP</button>
    <button type="button" class="quiet" disabled={sheet.readonly || xp === 0} aria-label={t('sheet.less', { name: 'XP' })} onclick={() => sheet.set(xpAt, xp - 1)}>−1</button>
  </div>
  {#if xp >= needed}<p class="level-up">{t('sheet.levelUpReady')}</p>{/if}
{/if}

<style>
  .xp {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
    margin: var(--space-2) 0;
  }
  .label {
    font-weight: 600;
    min-width: 4rem;
  }
  .boxes {
    display: inline-flex;
    flex-wrap: wrap;
  }
  .count {
    color: var(--color-muted);
  }
  button {
    font: inherit;
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  .quiet {
    border-color: var(--color-line);
    color: var(--color-muted);
  }
  .level-up {
    background: var(--color-paper);
    border-left: 3px solid var(--color-good);
    padding: var(--space-1) var(--space-2);
    margin: 0;
    font-size: var(--font-size-small);
  }
</style>
