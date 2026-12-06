<!--
  XP as a row of boxes toward the next level (INTERFACE.md A2, Sheet): 6 + 2 × level boxes, a +1 button.
  XP can go past the boxes (Book I p. 81: levelling up subtracts only 6 + 2 × level, the rest stays;
  decided 2026-12-06): a mark at the level-up line, the extra boxes set apart after it, how many are
  extra, and while there is enough, Burn Brightly (p. 231: spend 2 XP after a roll for +1). Levelling
  up (step 4.3): a Level up button opens LevelUpDialog. The same row on the Sheet and the Playbook tab (decided 2026-12-06).
-->
<script lang="ts">
  import type { Entry, TrackBlock } from '../../core/model'
  import { trackValue, valueReference, xpNeeded } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'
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
    <span class="boxes">
      {#each { length: needed } as _, index (index)}
        <Tick checked={xp > index} disabled={sheet.readonly} label={`XP ${index + 1}`} onclick={() => tick(index)} />
      {/each}
      {#if extra}
        <span class="line" title={t('sheet.xpLine')} aria-hidden="true"></span>
        <span class="extra">
          {#each { length: extra } as _, n (n)}
            <Tick checked disabled={sheet.readonly} label={`XP ${needed + n + 1}`} onclick={() => tick(needed + n)} />
          {/each}
        </span>
      {/if}
    </span>
    <span class="count">{xp}/{needed}{#if extra}{` · `}{t('sheet.xpExtra', { count: extra })}{/if}</span>
    <button type="button" disabled={sheet.readonly} onclick={() => sheet.set(xpAt, xp + 1)}>+1 XP</button>
    <button type="button" class="quiet" disabled={sheet.readonly || xp === 0} aria-label={t('sheet.less', { name: 'XP' })} onclick={() => sheet.set(xpAt, xp - 1)}>−1</button>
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
  .line {
    align-self: stretch;
    width: 2px;
    margin: 0 var(--space-1);
    background: var(--color-good);
  }
  .extra {
    display: inline-flex;
    flex-wrap: wrap;
    background: var(--color-paper);
    border-radius: var(--radius-small);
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
    color: var(--color-card) !important;
    background: var(--color-accent) !important;
    border-color: var(--color-accent) !important;
  }
</style>
