<!--
  XP as a row of boxes toward the next level (INTERFACE.md A2, Sheet): 6 + 2 × level boxes, a +1 button.
  XP can go past the boxes (Book I p. 81: levelling up subtracts only 6 + 2 × level, the rest stays;
  decided 2026-12-06): a mark at the level-up line, the extra boxes set apart after it, how many are
  extra, and while there is enough, Burn Brightly (p. 231: spend 2 XP after a roll for +1). Levelling
  up (step 4.3): a Level up button opens LevelUpDialog. The same row on the Sheet and the Playbook tab (decided 2026-12-06).
  Changed 2026-12-06 (the user): one segmented bar instead of boxes and +1/−1 buttons: a tap on a segment
  fills XP up to it, a tap on the last filled one takes one off; a full bar turns green; XP past the
  line shows as "+N" next to the bar (each tap on it adds one more).
-->
<script lang="ts">
  import type { Entry, TrackBlock } from '../../core/model'
  import { trackValue, valueReference, xpNeeded } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import { useSheet } from './sheetContext'
  import LevelUpDialog from './LevelUpDialog.svelte'

  let { playbook }: { playbook: Entry } = $props()
  const sheet = useSheet()
  const trackOf = (id: string) => playbook.blocks.find((b): b is TrackBlock => b.type === 'track' && b.id === id)
  const xpBlock = $derived(trackOf('xp'))
  const levelBlock = $derived(trackOf('level'))
  const xpAt = $derived(valueReference(playbook.id, 'xp'))
  const xp = $derived(xpBlock ? trackValue(sheet.values[xpAt], xpBlock) : 0)
  const level = $derived(levelBlock ? trackValue(sheet.values[valueReference(playbook.id, 'level')], levelBlock) : 1)
  const needed = $derived(xpNeeded(level))
  const extra = $derived(Math.max(0, xp - needed))
  const canLevel = $derived(!sheet.readonly && sheet.playbookId === playbook.id)
  let levelUpOpen = $state(false)
  const tick = (index: number) => sheet.set(xpAt, xp === index + 1 ? index : index + 1)
</script>

{#if xpBlock}
  <div class="xp">
    <span class="label">XP</span>
    <span class="bar" class:full={xp >= needed} role="group" aria-label={`XP ${xp}/${needed}`}>
      {#each { length: needed } as _, index (index)}
        <button type="button" class="segment compact" class:on={xp > index} aria-pressed={xp > index} aria-label={`XP ${index + 1}`} disabled={sheet.readonly} onclick={() => tick(index)}></button>
      {/each}
    </span>
    {#if xp >= needed}
      <button type="button" class="beyond" title={t('sheet.xpLine')} aria-label={t('sheet.more', { name: 'XP' })} disabled={sheet.readonly} onclick={() => sheet.set(xpAt, xp + 1)}>{extra ? `+${extra}` : "+"}</button>
    {/if}
    <span class="count">{xp}/{needed}</span>
  </div>
  {#if xp >= needed}
    <div class="level-up">
      <p>{t('sheet.levelUpReady', { needed, rest: extra })}</p>
      {#if canLevel}<p><button type="button" class="level" onclick={() => (levelUpOpen = true)}>⬆ {t('levelUp.button', { level: level + 1 })}</button></p>{/if}
      <p>
        {t('sheet.burnBrightly')}
        <button type="button" disabled={sheet.readonly || xp < 2} onclick={() => sheet.set(xpAt, xp - 2)}>{t('sheet.burnBrightlyButton')}</button>
      </p>
    </div>
  {/if}
{/if}
{#if canLevel}<LevelUpDialog {playbook} bind:open={levelUpOpen} />{/if}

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
  .label {
    min-width: 0;
  }
  .bar {
    flex: 1;
    min-width: 10rem;
    display: flex;
    gap: 3px;
  }
  .segment {
    flex: 1;
    min-width: 0;
    height: 2.25rem;
    padding: 0;
    border: var(--tile-border, 1px solid var(--color-line));
    border-radius: 2px;
    background: var(--tile-bg, var(--color-card));
    cursor: pointer;
  }
  /* Touch screens: the full 44px height (step 7.1). */
  @media (pointer: coarse) {
    .segment,
    .beyond {
      height: var(--tap-size);
    }
  }
  .segment:first-child {
    border-radius: var(--radius-small) 2px 2px var(--radius-small);
  }
  .segment:last-child {
    border-radius: 2px var(--radius-small) var(--radius-small) 2px;
  }
  .segment.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
  }
  .full .segment.on {
    background: var(--color-good);
    border-color: var(--color-good);
  }
  .beyond {
    min-width: 2.75rem;
    height: 2.25rem;
    padding: 0 var(--space-2);
    font-weight: 700;
    border-color: var(--color-good);
    color: var(--color-good);
  }
  .count {
    color: var(--color-muted);
    min-width: 2.5rem;
    text-align: right;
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
  .level-up {
    background: var(--color-paper);
    border-left: 3px solid var(--color-good);
    padding: var(--space-1) var(--space-2);
    margin: 0;
    font-size: var(--font-size-small);
  }
  .level-up p {
    margin: var(--space-1) 0;
  }
  .level-up button {
    padding: 0 var(--space-2);
    margin-left: var(--space-1);
  }
  .level {
    font-weight: 700;
    color: var(--color-on-accent) !important;
    background: var(--color-accent) !important;
    border-color: var(--color-accent) !important;
  }
</style>
