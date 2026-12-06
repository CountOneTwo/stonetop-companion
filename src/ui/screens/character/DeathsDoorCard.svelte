<!--
  On the Sheet, under HP (decided 2026-12-06, the user): when HP drops to 0 the character is dying,
  so Death's Door shows up by itself with its roll. ✕ closes it until HP drops to 0 again; HP back
  above 0 (a slip of the finger) takes it away.
-->
<script lang="ts">
  import type { Entry } from '../../../core/model'
  import { keyNumbers } from '../../../core/sheet'
  import { t } from '../../../texts/texts'
  import DeathsDoorText from '../../blocks/DeathsDoorText.svelte'
  import { useSheet } from '../../blocks/sheetContext'

  let { playbook }: { playbook: Entry } = $props()
  const sheet = useSheet()
  const dying = $derived(keyNumbers(playbook, sheet.values).hp === 0)
  let closed = $state(false)
  $effect(() => {
    if (!dying) closed = false
  })
</script>

{#if dying && !closed}
  <section class="door" role="alert" aria-label={t('deathsDoor.title')}>
    <header>
      <h3>☠ {t('deathsDoor.title')}</h3>
      <button type="button" class="close" aria-label={t('dice.close')} title={t('dice.close')} onclick={() => (closed = true)}>✕</button>
    </header>
    <p class="hint">{t('deathsDoor.hint')}</p>
    <DeathsDoorText {playbook} values={sheet.values} />
  </section>
{/if}

<style>
  .door {
    border: 2px solid var(--color-bad);
    border-radius: var(--radius);
    background: var(--color-card);
    padding: var(--space-2) var(--space-3);
    margin-top: var(--space-2);
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--space-2);
  }
  h3 {
    margin: 0;
    color: var(--color-bad);
  }
  .close {
    border: none;
    background: none;
    font: inherit;
    color: var(--color-muted);
    cursor: pointer;
  }
  .hint {
    margin: var(--space-1) 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
</style>
