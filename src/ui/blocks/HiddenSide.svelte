<!--
  An arcanum's hidden side outside a character (finder, reference): folded, opened on purpose
  ("Hidden side (spoiler, for the GM)"). Decided 2026-12-06 (the user), step 5.3.
  A place's GM-only section (step 8.6) folds the same way where it stands, under its own `label`, with
  its own content (`children`: its tables as chips).
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Block } from '../../core/model'
  import { t } from '../../texts/texts'
  import BlockList from './BlockList.svelte'
  import { provideHidden } from './hiddenContext'

  let { blocks = [], entryId, label, children }: { blocks?: Block[]; entryId: string; label?: string; children?: Snippet } = $props()
  let open = $state(false)
  provideHidden(() => 'shown')
</script>

<details class="spoiler" bind:open>
  <summary>{label ?? t('arcana.spoiler')}</summary>
  {#if open}{#if children}{@render children()}{:else}<BlockList {blocks} {entryId} />{/if}{/if}
</details>

<style>
  .spoiler {
    margin-top: var(--space-3);
    border: 1px dashed var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-1) var(--space-2);
  }
  summary {
    cursor: pointer;
    color: var(--color-muted);
    font-weight: 600;
  }
</style>
