<!--
  An arcanum's hidden side outside a character (finder, reference): folded, opened on purpose
  ("Hidden side (spoiler, for the GM)"). Decided 2026-12-06 (the user), step 5.3.
-->
<script lang="ts">
  import type { Block } from '../../core/model'
  import { t } from '../../texts/texts'
  import BlockList from './BlockList.svelte'
  import { provideHidden } from './hiddenContext'

  let { blocks, entryId }: { blocks: Block[]; entryId: string } = $props()
  let open = $state(false)
  provideHidden(() => 'shown')
</script>

<details class="spoiler" bind:open>
  <summary>{t('arcana.spoiler')}</summary>
  {#if open}<BlockList {blocks} {entryId} />{/if}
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
